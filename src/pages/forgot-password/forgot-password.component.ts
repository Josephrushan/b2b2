import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SiteConfigService } from '../../services/site-config.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
})
export class ForgotPasswordComponent {
  private fb: FormBuilder = inject(FormBuilder);
  siteConfigService = inject(SiteConfigService);
  private authService = inject(AuthService);

  isSubmitting = signal(false);
  emailSent = signal(false);
  resetError = signal<string | null>(null);

  forgotPasswordForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  async onSubmit(): Promise<void> {
    this.resetError.set(null);
    this.forgotPasswordForm.markAllAsTouched();
    if (this.forgotPasswordForm.invalid) {
      return;
    }

    this.isSubmitting.set(true);
    const email = this.forgotPasswordForm.value.email ?? '';
    
    const result = await this.authService.sendPasswordResetEmail(email);

    if (result.success) {
      this.emailSent.set(true);
    } else {
      this.resetError.set('Failed to send reset email. Please check the address and try again.');
    }

    this.isSubmitting.set(false);
  }
}