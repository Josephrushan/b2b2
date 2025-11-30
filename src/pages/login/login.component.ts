import { Component, ChangeDetectionStrategy, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SiteConfigService } from '../../services/site-config.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
})
export class LoginComponent implements OnInit {
  private fb: FormBuilder = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  siteConfigService = inject(SiteConfigService);

  loginError = signal<string | null>(null);
  signupSuccess = signal(false);
  passwordResetSuccess = signal(false);
  isSubmitting = signal(false);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  constructor() {
    this.loginForm.valueChanges.subscribe(() => {
      if (this.loginError()) {
        this.loginError.set(null);
      }
    });
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/shop']);
    }

    const navigation = this.router.getCurrentNavigation();
    if (navigation?.extras.state?.['signedUp']) {
      this.signupSuccess.set(true);
    }
    if (navigation?.extras.state?.['passwordReset']) {
      this.passwordResetSuccess.set(true);
    }
  }

  async onSubmit(): Promise<void> {
    this.loginError.set(null);
    if (this.loginForm.invalid) return;
    
    this.isSubmitting.set(true);
    
    const email = this.loginForm.value.email ?? '';
    const password = this.loginForm.value.password ?? '';
    const result = await this.authService.login(email, password);
    
    if (!result.success) {
      this.loginError.set(result.error ?? 'An unknown error occurred.');
    }
    
    this.isSubmitting.set(false);
  }
}