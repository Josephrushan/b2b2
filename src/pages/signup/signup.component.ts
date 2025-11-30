import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl, ValidationErrors, FormGroup } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SiteConfigService } from '../../services/site-config.service';
import { AuthService } from '../../services/auth.service';
import { AccountService } from '../../services/account.service';
import { AccountDetails } from '../../models/account.model';

// Custom validator for password matching
export function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  return password && confirmPassword && password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
})
export class SignupComponent {
  private fb: FormBuilder = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private accountService = inject(AccountService);
  siteConfigService = inject(SiteConfigService);

  signupError = signal<string | null>(null);
  isSubmitting = signal(false);

  signupForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    passwordGroup: this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
    }, { validators: passwordMatchValidator }),
    shipping: this.fb.group({
      companyName: ['', Validators.required],
      contactName: ['', Validators.required],
      address: ['', Validators.required],
      city: ['', Validators.required],
      state: ['', Validators.required],
      zipCode: ['', Validators.required],
      whatsapp: [''],
    })
  });

  // Helper for easier template access
  get passwordGroup(): FormGroup {
    return this.signupForm.get('passwordGroup') as FormGroup;
  }

  async onSubmit(): Promise<void> {
    this.signupError.set(null);
    this.signupForm.markAllAsTouched();
    
    if (this.signupForm.invalid) {
      // Inline validation messages will now appear, so we just stop submission.
      return;
    }

    this.isSubmitting.set(true);

    const email = this.signupForm.value.email ?? '';
    const password = this.passwordGroup.value.password ?? '';
    
    try {
      const result = await this.authService.signup(email, password);

      if (result.success && result.userCredential) {
        const shippingDetails = this.signupForm.get('shipping')?.value;
        const accountData: Partial<AccountDetails> = { 
          shipping: shippingDetails as any,
          billing: shippingDetails as any,
          billingSameAsShipping: true 
        };
        // Create user document in Firestore
        await this.accountService.createUserDocument(result.userCredential.user.uid, email, accountData);

        this.router.navigate(['/login'], { state: { signedUp: true } });
      } else {
        this.signupError.set(result.error ?? 'An unknown error occurred.');
      }
    } catch(error) {
      this.signupError.set('An unexpected error occurred. Please try again.');
    } finally {
      this.isSubmitting.set(false);
    }
  }
}