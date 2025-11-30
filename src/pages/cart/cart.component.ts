import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { CartItem } from '../../models/product.model';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, CurrencyPipe, RouterLink],
})
export class CartComponent {
  cartService = inject(CartService);

  updateQuantity(productId: string, variantId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    let quantity = parseInt(input.value, 10);
    
    if (isNaN(quantity) || quantity < 1) {
      quantity = 1;
      input.value = '1';
    }

    this.cartService.updateQuantity(productId, variantId, quantity);
  }
}
