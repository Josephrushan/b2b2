import { Component, ChangeDetectionStrategy, inject, signal, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { AccountService } from '../../services/account.service';
import { Address } from '../../models/account.model';
import { SiteConfigService } from '../../services/site-config.service';
import { Order } from '../../models/product.model';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, CurrencyPipe, ReactiveFormsModule],
})
export class CheckoutComponent implements OnInit {
  cartService = inject(CartService);
  siteConfigService = inject(SiteConfigService);
  private orderService = inject(OrderService);
  private accountService = inject(AccountService);
  private fb: FormBuilder = inject(FormBuilder);
  private router = inject(Router);

  isSubmitting = signal(false);

  checkoutForm = this.fb.group({
    shipping: this.fb.group({
      companyName: ['', Validators.required],
      contactName: ['', Validators.required],
      address: ['', Validators.required],
      city: ['', Validators.required],
      state: ['', Validators.required],
      zipCode: ['', Validators.required],
      whatsapp: [''],
    }),
    billingSameAsShipping: [true],
    billing: this.fb.group({
      companyName: [''],
      contactName: [''],
      address: [''],
      city: [''],
      state: [''],
      zipCode: [''],
    }),
    paymentMethod: ['invoice' as Order['paymentMethod'], Validators.required],
    creditCard: this.fb.group({
      cardName: [''],
      cardNumber: [''],
      cardExpiry: [''],
      cardCvc: [''],
    })
  });

  ngOnInit(): void {
    if (this.cartService.totalItems() === 0) {
      this.router.navigate(['/shop']);
    }
    
    // Pre-populate form with saved account details
    const accountDetails = this.accountService.accountDetails();
    if (accountDetails) {
      this.checkoutForm.patchValue(accountDetails);
    }

    const billingGroup = this.checkoutForm.get('billing') as FormGroup;
    const billingSameAsShippingCtrl = this.checkoutForm.get('billingSameAsShipping');

    const updateBillingValidators = (isSame: boolean | null | undefined) => {
      if (isSame) {
        billingGroup.reset();
        billingGroup.disable();
        Object.keys(billingGroup.controls).forEach(key => {
          billingGroup.get(key)?.clearValidators();
          billingGroup.get(key)?.updateValueAndValidity();
        });
      } else {
        billingGroup.enable();
        Object.keys(billingGroup.controls).forEach(key => {
          billingGroup.get(key)?.setValidators([Validators.required]);
          billingGroup.get(key)?.updateValueAndValidity();
        });
      }
    };
    
    // Set initial state for billing section based on (potentially pre-populated) checkbox value
    updateBillingValidators(billingSameAsShippingCtrl?.value);

    // Listen for changes to the checkbox
    billingSameAsShippingCtrl?.valueChanges.subscribe(isSame => {
      updateBillingValidators(isSame);
    });

    // Dynamic validators for credit card
    const creditCardGroup = this.checkoutForm.get('creditCard');
    const paymentMethodCtrl = this.checkoutForm.get('paymentMethod');

    const updateCreditCardValidators = (method: string | null) => {
        if (method === 'card') {
            creditCardGroup?.get('cardName')?.setValidators([Validators.required]);
            creditCardGroup?.get('cardNumber')?.setValidators([Validators.required, Validators.pattern(/^\d{16}$/)]);
            creditCardGroup?.get('cardExpiry')?.setValidators([Validators.required, Validators.pattern(/^(0[1-9]|1[0-2])\s?\/\s?\d{2}$/)]);
            creditCardGroup?.get('cardCvc')?.setValidators([Validators.required, Validators.pattern(/^\d{3,4}$/)]);
        } else {
            creditCardGroup?.get('cardName')?.clearValidators();
            creditCardGroup?.get('cardNumber')?.clearValidators();
            creditCardGroup?.get('cardExpiry')?.clearValidators();
            creditCardGroup?.get('cardCvc')?.clearValidators();
            creditCardGroup?.reset();
        }
        creditCardGroup?.updateValueAndValidity();
    };

    updateCreditCardValidators(paymentMethodCtrl?.value);

    paymentMethodCtrl?.valueChanges.subscribe(method => {
       updateCreditCardValidators(method);
    });
  }

  async placeOrder(): Promise<void> {
    this.checkoutForm.markAllAsTouched();
    if (this.checkoutForm.invalid) {
      return;
    }
    this.isSubmitting.set(true);
    const formValue = this.checkoutForm.value;
    const shippingAddress = formValue.shipping;
    const paymentMethod = formValue.paymentMethod;

    if (!shippingAddress || !paymentMethod) {
      this.isSubmitting.set(false);
      return;
    }

    try {
      const newOrderId = await this.orderService.addOrder(
        this.cartService.cartItems(), 
        this.cartService.totalPrice(),
        shippingAddress as Address,
        paymentMethod as Order['paymentMethod']
      );
      this.cartService.clearCart();
      this.router.navigate(['/order-confirmation', newOrderId]);
    } catch (error) {
      console.error("Error placing order:", error);
      // Optionally show an error message to the user
    } finally {
      this.isSubmitting.set(false);
    }
  }
}