import { Component, ChangeDetectionStrategy, inject, signal, input, computed, effect } from '@angular/core';
import { CommonModule, CurrencyPipe, Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { Product, Category, ProductVariant } from '../../models/product.model';
import { SiteConfigService } from '../../services/site-config.service';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, CurrencyPipe, RouterLink],
})
export class ProductDetailComponent {
  id = input.required<string>();

  private productService = inject(ProductService);
  private location: Location = inject(Location);
  cartService = inject(CartService);
  siteConfigService = inject(SiteConfigService);

  product = signal<Product | undefined | null>(undefined); // undefined: loading, null: not found
  category = signal<Category | undefined>(undefined);
  
  selectedVariant = signal<ProductVariant | null>(null);

  constructor() {
    effect(() => {
        const p = this.product();
        if (p && p.variants.length > 0) {
            const currentVariantInProduct = p.variants.some(v => v.id === this.selectedVariant()?.id);
            if (!this.selectedVariant() || !currentVariantInProduct) {
                this.selectVariant(p.variants[0]);
            }
        }
    });

    // Fetch product when ID changes
    effect(async (onCleanup) => {
      const productId = this.id();
      this.product.set(undefined); // Start loading
      
      const p = await this.productService.getProductById(productId);
      this.product.set(p ?? null);

      if (p) {
        const c = await this.productService.getCategoryById(p.categoryId);
        this.category.set(c);
      }
    }, { allowSignalWrites: true });
  }
  
  goBack(): void {
    this.location.back();
  }

  selectVariant(variant: ProductVariant): void {
    this.selectedVariant.set(variant);
  }
  
  onAddToCart(): void {
    const p = this.product();
    const v = this.selectedVariant();
    if (p && v) {
        this.cartService.addToCart(p as Product, v);
    }
  }
}
