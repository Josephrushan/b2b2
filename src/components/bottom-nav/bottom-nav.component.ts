import { Component, ChangeDetectionStrategy, inject, signal, effect, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, NavigationEnd } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';

interface NavLink {
  path: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-bottom-nav',
  templateUrl: './bottom-nav.component.html',
  styleUrls: ['./bottom-nav.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink],
})
export class BottomNavComponent {
  authService = inject(AuthService);
  cartService = inject(CartService);
  router = inject(Router);

  activeLink = signal('/shop');
  activatingIndex = signal<number | null>(null);

  constructor() {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        const url = event.urlAfterRedirects.split('?')[0];
        // Handle cases where the path is /product/xyz, it should still highlight shop
        if (url.startsWith('/product')) {
          this.activeLink.set('/shop');
        } else if (url.startsWith('/order')) {
          this.activeLink.set('/orders');
        }
        else {
          this.activeLink.set(url);
        }
      }
    });

    effect((onCleanup) => {
      const newIndex = this.activeLinkIndex();
      this.activatingIndex.set(newIndex);
      
      const timeoutId = setTimeout(() => {
        // Only nullify if it's still the same index, preventing race conditions on fast clicks
        if (this.activatingIndex() === newIndex) {
          this.activatingIndex.set(null);
        }
      }, 600); // This duration should match the CSS animation duration

      onCleanup(() => {
        clearTimeout(timeoutId);
      });
    }, { allowSignalWrites: true });
  }

  navLinks = computed<NavLink[]>(() => {
    const isAuthenticated = this.authService.isAuthenticated();
    const isAdmin = this.authService.isAdmin();

    const links: NavLink[] = [
      { path: '/shop', label: 'Shop', icon: 'shop' }
    ];

    if (isAuthenticated) {
      links.push({ path: '/orders', label: 'Orders', icon: 'orders' });
      if (isAdmin) {
        links.push({ path: '/admin', label: 'Admin', icon: 'admin' });
      } else {
        links.push({ path: '/cart', label: 'Cart', icon: 'cart' });
        links.push({ path: '/account', label: 'Account', icon: 'account' });
      }
    } else {
      // This case is unlikely as bottom nav is hidden on splash/login
      // but we handle it for completeness.
      links.push({ path: '/login', label: 'Login', icon: 'login' });
    }
    
    return links;
  });

  activeLinkIndex = computed(() => {
    const currentPath = this.activeLink();
    const index = this.navLinks().findIndex(link => link.path === currentPath);
    return index > -1 ? index : 0;
  });

  isActive(path: string): boolean {
    return this.activeLink() === path;
  }
}
