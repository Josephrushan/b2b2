import { Component, ChangeDetectionStrategy, inject, Renderer2, effect, signal } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';

import { HeaderComponent } from './components/header/header.component';
import { BottomNavComponent } from './components/bottom-nav/bottom-nav.component';
import { ToastComponent } from './components/toast/toast.component';
import { SiteConfigService } from './services/site-config.service';
import { FirebaseService } from './services/firebase.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterOutlet,
    HeaderComponent,
    BottomNavComponent,
    ToastComponent
  ],
  host: {
    '[class]': "'theme-' + siteConfigService.theme()",
  }
})
export class AppComponent {
  title = 'Wholesale Ordering Platform';
  siteConfigService = inject(SiteConfigService);
  private firebaseService = inject(FirebaseService);
  isFirebaseConfigured = this.firebaseService.isConfigured;

  private renderer = inject(Renderer2);
  private document: Document = inject(DOCUMENT);
  private router = inject(Router);
  
  showLayout = signal(true);

  constructor() {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        const url = event.urlAfterRedirects;
        if (url.includes('/login') || url.includes('/signup') || url.includes('/splash')) {
          this.showLayout.set(false);
        } else {
          this.showLayout.set(true);
        }
      }
    });

    effect(() => {
      const mode = this.siteConfigService.colorMode();
      if (mode === 'dark') {
        this.renderer.addClass(this.document.documentElement, 'dark');
      } else {
        this.renderer.removeClass(this.document.documentElement, 'dark');
      }
    });

    // Effect for favicon
    effect(() => {
        const faviconUrl = this.siteConfigService.faviconUrl();
        let link: HTMLLinkElement | null = this.document.querySelector(`link[rel*='icon']`);
        if (!link) {
            link = this.renderer.createElement('link');
            link.rel = 'icon';
            this.renderer.appendChild(this.document.head, link);
        }
        link.href = faviconUrl || 'data:;base64,iVBORw0KGgo='; // Default empty favicon
    });

    // Effect for custom color override
    effect(() => {
        const customColor = this.siteConfigService.customPrimaryColor();
        const root = this.document.documentElement;
        if (customColor) {
            const rgb = this.hexToRgb(customColor);
            if (rgb) {
                root.style.setProperty('--color-primary', `${rgb.r} ${rgb.g} ${rgb.b}`);
                
                const hoverHex = this.darkenColor(customColor, 10);
                const hoverRgb = this.hexToRgb(hoverHex);
                if (hoverRgb) {
                    root.style.setProperty('--color-primary-hover', `${hoverRgb.r} ${hoverRgb.g} ${hoverRgb.b}`);
                }
            }
        } else {
            // Clear the custom properties to fall back to the theme classes
            root.style.removeProperty('--color-primary');
            root.style.removeProperty('--color-primary-hover');
        }
    });

    // Effect for splash spinner color
    effect(() => {
        const spinnerColor = this.siteConfigService.splashSpinnerColor();
        const root = this.document.documentElement;
        if (spinnerColor) {
            root.style.setProperty('--spinner-color', spinnerColor);
        } else {
            root.style.removeProperty('--spinner-color');
        }
    });
  }

  private hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : null;
  }

  private darkenColor(hex: string, percent: number): string {
    const rgb = this.hexToRgb(hex);
    if (!rgb) return hex;

    let { r, g, b } = rgb;
    r = Math.floor(r * (100 - percent) / 100);
    g = Math.floor(g * (100 - percent) / 100);
    b = Math.floor(b * (100 - percent) / 100);
    r = (r < 0) ? 0 : r;
    g = (g < 0) ? 0 : g;
    b = (b < 0) ? 0 : b;

    const toHex = (c: number) => ('00' + c.toString(16)).slice(-2);
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }
}