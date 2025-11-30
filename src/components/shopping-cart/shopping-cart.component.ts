import { Component, ChangeDetectionStrategy, inject, output } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-shopping-cart',
  templateUrl: './shopping-cart.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, CurrencyPipe, RouterLink],
})
export class ShoppingCartComponent {
  cartService = inject(CartService);
  closeCart = output<void>();

  updateQuantity(productId: string, variantId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const quantity = parseInt(input.value, 10);
    if (!isNaN(quantity)) {
      this.cartService.updateQuantity(productId, variantId, quantity);
    }
  }

  onClose(): void {
    this.closeCart.emit();
  }
}
