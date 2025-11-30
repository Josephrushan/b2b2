import { Component, ChangeDetectionStrategy, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, AbstractControl, ValidationErrors } from '@angular/forms';
import { AccountService } from '../../services/account.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { AccountDetails, UserProfile } from '../../models/account.model';

// Custom validator for password matching
export function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('newPassword')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  return password && confirmPassword && password === confirmPassword ? null : { passwordMismatch: true };
}


@Component({
  selector: 'app-account',
  templateUrl: './account.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule],
})
export class AccountComponent implements OnInit {
  private accountService = inject(AccountService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private fb: FormBuilder = inject(FormBuilder);

  isSavingAddress = signal(false);
  isSavingProfile = signal(false);
  isChangingPassword = signal(false);
  changePasswordError = signal<string | null>(null);

  profileForm = this.fb.group({
    contactName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
  });

  passwordForm = this.fb.group({
    currentPassword: ['', Validators.required], // Note: Firebase requires re-authentication for this, not just checking the password. We are simplifying here.
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  }, { validators: passwordMatchValidator });

  addressForm = this.fb.group({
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
  });

  ngOnInit(): void {
    // Pre-populate profile form
    const userProfile = this.accountService.userProfile();
    if (userProfile) {
      this.profileForm.patchValue(userProfile);
    }

    // Pre-populate address form
    const accountDetails = this.accountService.accountDetails();
    if (accountDetails) {
      this.addressForm.patchValue(accountDetails);
    }

    const billingGroup = this.addressForm.get('billing') as FormGroup;
    const billingSameAsShippingCtrl = this.addressForm.get('billingSameAsShipping');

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

    updateBillingValidators(billingSameAsShippingCtrl?.value);

    billingSameAsShippingCtrl?.valueChanges.subscribe(isSame => {
      updateBillingValidators(isSame);
    });
  }
  
  async saveProfile(): Promise<void> {
    this.profileForm.markAllAsTouched();
    if (this.profileForm.invalid) return;
    
    this.isSavingProfile.set(true);

    const user = this.authService.currentUser();
    if (!user) {
        this.toastService.show('You must be logged in to save your profile.', 'error');
        this.isSavingProfile.set(false);
        return;
    }
    
    await this.accountService.updateUserProfile(user.uid, this.profileForm.value as UserProfile);
    this.isSavingProfile.set(false);
    this.toastService.show('Profile saved successfully!', 'success');
  }

  async changePassword(): Promise<void> {
    this.passwordForm.markAllAsTouched();
    this.changePasswordError.set(null);

    if (this.passwordForm.invalid) {
      if (this.passwordForm.errors?.['passwordMismatch']) {
        this.changePasswordError.set('New passwords do not match.');
      }
      return;
    }

    this.isChangingPassword.set(true);
    
    const { newPassword } = this.passwordForm.value;

    const response = await this.authService.updateUserPassword(newPassword!);

    if (response.success) {
      this.toastService.show('Password changed successfully!', 'success');
      this.passwordForm.reset();
    } else {
      this.changePasswordError.set(response.error ?? 'An unknown error occurred.');
    }
    this.isChangingPassword.set(false);
  }

  async saveAddresses(): Promise<void> {
    this.addressForm.markAllAsTouched();
    if (this.addressForm.invalid) {
      return;
    }
    this.isSavingAddress.set(true);

    const user = this.authService.currentUser();
    if (!user) {
        this.toastService.show('You must be logged in to save addresses.', 'error');
        this.isSavingAddress.set(false);
        return;
    }

    const formValue = this.addressForm.getRawValue() as AccountDetails;
    await this.accountService.updateAccountDetails(user.uid, formValue);
    
    this.isSavingAddress.set(false);
    this.toastService.show('Address information saved!', 'success');
  }
}
