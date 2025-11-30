import { Component, ChangeDetectionStrategy, input, output, inject, signal, effect } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { Product, ProductVariant } from '../../models/product.model';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-quick-view',
  templateUrl: './quick-view.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, CurrencyPipe],
})
export class QuickViewComponent {
  product = input.required<Product>();
  close = output<void>();
  
  cartService = inject(CartService);
  
  selectedVariant = signal<ProductVariant | null>(null);
  showAddedMessage = signal(false);
  private timeoutId: any;

  constructor() {
    effect(() => {
      const p = this.product();
      if (p && p.variants.length > 0) {
        this.selectVariant(p.variants[0]);
      }
    });
  }

  onClose(event: MouseEvent): void {
    // Only close if backdrop is clicked, not content inside
    if ((event.target as HTMLElement).id === 'quick-view-backdrop') {
        this.close.emit();
    }
  }

  selectVariant(variant: ProductVariant): void {
    this.selectedVariant.set(variant);
  }

  onAddToCart(): void {
    const v = this.selectedVariant();
    if (v) {
        this.cartService.addToCart(this.product(), v);
        this.showAddedMessage.set(true);
        if (this.timeoutId) {
          clearTimeout(this.timeoutId);
        }
        this.timeoutId = setTimeout(() => {
          this.showAddedMessage.set(false);
        }, 2000);
    }
  }
}
