import { Component, ChangeDetectionStrategy, inject, Signal, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { SiteConfigService } from '../../services/site-config.service';

@Component({
  selector: 'app-splash',
  templateUrl: './splash.component.html',
  imports: [CommonModule],
})
export class SplashComponent {
  public siteConfigService = inject(SiteConfigService);
  private router = inject(Router);

  heroImageUrl: Signal<string> = this.siteConfigService.heroImageUrl;
  authLogoUrl: Signal<string | null> = this.siteConfigService.authLogoUrl;
  logoUrl: Signal<string | null> = this.siteConfigService.logoUrl;
  splashTitle: Signal<string> = this.siteConfigService.splashTitle;
  splashSubtitle: Signal<string> = this.siteConfigService.splashSubtitle;
  splashTitleType = this.siteConfigService.splashTitleType;
  splashTitleSvgUrl = this.siteConfigService.splashTitleSvgUrl;
  
  activeView = signal<'login' | 'signup'>('login');
  
  goTo(view: 'login' | 'signup'): void {
    this.activeView.set(view);
    // Navigate after a short delay to allow animation to be seen
    setTimeout(() => {
      this.router.navigate([`/${view}`]);
    }, 350);
  }
}