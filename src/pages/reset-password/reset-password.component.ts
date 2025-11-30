import { Component, ChangeDetectionStrategy, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { SiteConfigService } from '../../services/site-config.service';
import { AuthService } from '../../services/auth.service';

// Custom validator for password matching
export function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  return password && confirmPassword && password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  imports: [CommonModule, ReactiveFormsModule],
})
export class ResetPasswordComponent implements OnInit {
  private fb: FormBuilder = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private authService = inject(AuthService);
  siteConfigService = inject(SiteConfigService);

  isSubmitting = signal(false);
  resetError = signal<string | null>(null);
  resetCode = signal<string | null>(null);

  resetPasswordForm = this.fb.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  }, { validators: passwordMatchValidator });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const code = params.get('oobCode');
      if (code) {
        this.resetCode.set(code);
      } else {
        this.resetError.set('Invalid password reset link. Please request a new one.');
      }
    });
  }

  async onSubmit(): Promise<void> {
    this.resetError.set(null);
    this.resetPasswordForm.markAllAsTouched();
    const code = this.resetCode();

    if (this.resetPasswordForm.invalid) {
      if (this.resetPasswordForm.errors?.['passwordMismatch']) {
        this.resetError.set('Passwords do not match.');
      }
      return;
    }
    
    if (!code) {
       this.resetError.set('No reset code found. Please use the link from your email.');
       return;
    }

    this.isSubmitting.set(true);

    const newPassword = this.resetPasswordForm.value.password ?? '';
    const result = await this.authService.confirmPasswordReset(code, newPassword);

    if (result.success) {
      this.router.navigate(['/login'], { state: { passwordReset: true } });
    } else {
      this.resetError.set('Failed to reset password. The link may have expired.');
    }

    this.isSubmitting.set(false);
  }
}