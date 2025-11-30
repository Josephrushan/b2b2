import { Injectable, signal, computed, inject } from '@angular/core';
import { Product, CartItem, ProductVariant } from '../models/product.model';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root',
})
export class CartService {
  cartItems = signal<CartItem[]>([]);
  private toastService = inject(ToastService);

  totalItems = computed(() =>
    this.cartItems().reduce((acc, item) => acc + item.quantity, 0)
  );

  totalPrice = computed(() =>
    this.cartItems().reduce(
      (acc, item) => acc + (item.variant.price ?? item.product.salePrice ?? item.product.price) * item.quantity,
      0
    )
  );

  addToCart(product: Product, variant: ProductVariant): void {
    this.cartItems.update((items) => {
      const existingItem = items.find(
        (item) => item.product.id === product.id && item.variant.id === variant.id
      );
      if (existingItem) {
        return items.map((item) =>
          item.product.id === product.id && item.variant.id === variant.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...items, { product, variant, quantity: 1 }];
    });
    this.toastService.show(`${product.name} added to cart`, 'success');
  }

  updateQuantity(productId: string, variantId: string, quantity: number): void {
    this.cartItems.update((items) =>
      items
        .map((item) =>
          item.product.id === productId && item.variant.id === variantId 
            ? { ...item, quantity } 
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  removeFromCart(productId: string, variantId: string): void {
    this.cartItems.update((items) =>
      items.filter((item) => !(item.product.id === productId && item.variant.id === variantId))
    );
    this.toastService.show(`Item removed from cart`, 'info');
  }

  clearCart(): void {
    this.cartItems.set([]);
    this.toastService.show('Cart cleared', 'info');
  }
}
