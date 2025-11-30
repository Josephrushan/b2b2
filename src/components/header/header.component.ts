import { Component, ChangeDetectionStrategy, inject, signal, computed, ElementRef, Renderer2, effect } from '@angular/core';
import { CommonModule, CurrencyPipe, DOCUMENT } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { ProductService } from '../../services/product.service';
import { FilterService } from '../../services/filter.service';
import { OrderService } from '../../services/order.service';
import { SiteConfigService } from '../../services/site-config.service';
import { Category } from '../../models/product.model';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, CurrencyPipe, RouterLink, RouterLinkActive],
  host: {
    '(document:click)': 'onDocumentClick($event)',
  }
})
export class HeaderComponent {
  cartService = inject(CartService);
  authService = inject(AuthService);
  orderService = inject(OrderService);
  siteConfigService = inject(SiteConfigService);
  private productService = inject(ProductService);
  private filterService = inject(FilterService);
  private router = inject(Router);
  private elementRef = inject(ElementRef);
  private renderer = inject(Renderer2);
  private document = inject(DOCUMENT);

  isShopDropdownOpen = signal(false);
  isMobileMenuOpen = signal(false);
  isProfileDropdownOpen = signal(false);

  categories = this.productService.categories;
  currentUser = this.authService.currentUser;

  userInitials = computed(() => {
    const user = this.currentUser();
    if (!user) return '';
    const name = user.displayName;
    const email = user.email;

    if (name) {
      const parts = name.split(' ').filter(p => p);
      if (parts.length > 1) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      }
      return parts[0][0].toUpperCase();
    }
    if (email) {
      return email[0].toUpperCase();
    }
    return '';
  });

  processingOrdersCount = computed(() => 
    this.orderService.orders().filter(o => o.status === 'Processing').length
  );
  
  private mobileMenuEffect = effect(() => {
    if (this.isMobileMenuOpen()) {
      this.renderer.addClass(this.document.body, 'overflow-hidden');
    } else {
      this.renderer.removeClass(this.document.body, 'overflow-hidden');
    }
  });

  toggleShopDropdown(): void {
    this.isShopDropdownOpen.update(v => !v);
  }
  
  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update(v => !v);
  }
  
  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  toggleProfileDropdown(): void {
    this.isProfileDropdownOpen.update(v => !v);
  }

  onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    
    // Mega Menu Click Away
    const megaMenuContainer = this.elementRef.nativeElement.querySelector('.shop-dropdown-container');
    const megaMenuPanel = this.elementRef.nativeElement.querySelector('.shop-dropdown-panel');
    if (!megaMenuContainer?.contains(target) && !megaMenuPanel?.contains(target)) {
      this.isShopDropdownOpen.set(false);
    }
    
    // Profile Dropdown Click Away
    const profileContainer = this.elementRef.nativeElement.querySelector('.profile-dropdown-container');
    const profilePanel = this.elementRef.nativeElement.querySelector('.profile-dropdown-panel');
    if (!profileContainer?.contains(target) && !profilePanel?.contains(target)) {
      this.isProfileDropdownOpen.set(false);
    }
  }

  logout(): void {
    this.isProfileDropdownOpen.set(false);
    this.isMobileMenuOpen.set(false);
    this.authService.logout();
  }

  selectCategoryAndNavigate(categoryId: string | 'all'): void {
    this.filterService.setCategory(categoryId);
    this.router.navigate(['/shop']);
    this.isShopDropdownOpen.set(false);
    this.isMobileMenuOpen.set(false);
  }

  toggleColorMode(): void {
    const newMode = this.siteConfigService.colorMode() === 'light' ? 'dark' : 'light';
    this.siteConfigService.setColorMode(newMode);
  }
}
