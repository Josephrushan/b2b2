import { Component, ChangeDetectionStrategy, input, output, inject, signal, computed } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Product } from '../../models/product.model';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, CurrencyPipe, RouterLink],
})
export class ProductCardComponent {
  product = input.required<Product>();
  quickView = output<Product>();
  cartService = inject(CartService);

  totalStock = computed(() => {
    return this.product().variants.reduce((acc, v) => acc + v.stock, 0);
  });

  onAddToCart(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    
    const p = this.product();
    if (p.variants.length > 0) {
      this.cartService.addToCart(p, p.variants[0]);
    }
  }

  onQuickView(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.quickView.emit(this.product());
  }
}
