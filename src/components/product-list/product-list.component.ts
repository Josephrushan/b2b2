import { Component, ChangeDetectionStrategy, inject, computed, output } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ProductCardComponent } from '../product-card/product-card.component';
import { ProductService } from '../../services/product.service';
import { FilterService } from '../../services/filter.service';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-product-list',
  templateUrl: './product-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ProductCardComponent],
})
export class ProductListComponent {
  private productService = inject(ProductService);
  private filterService = inject(FilterService);
  
  quickView = output<Product>();

  private allProducts = this.productService.products;

  filteredProducts = computed(() => {
    const categoryId = this.filterService.selectedCategoryId();
    const searchTerm = this.filterService.searchTerm();
    const priceMax = this.filterService.priceMax();
    const stockStatus = this.filterService.stockStatus();
    
    let products = this.allProducts();

    // Filter by category
    if (categoryId !== 'all') {
      products = products.filter(p => p.categoryId === categoryId);
    }

    // Filter by search term
    if (searchTerm) {
      products = products.filter(p => 
        p.name.toLowerCase().includes(searchTerm) || 
        p.description.toLowerCase().includes(searchTerm)
      );
    }

    // Filter by price
    if (priceMax !== null) {
      products = products.filter(p => (p.salePrice ?? p.price) <= priceMax);
    }

    // Filter by stock
    if (stockStatus !== 'all') {
      products = products.filter(p => {
        // FIX: Calculate total stock from all variants instead of using non-existent p.stock
        const totalStock = p.variants.reduce((sum, variant) => sum + variant.stock, 0);
        switch (stockStatus) {
          case 'inStock':
            return totalStock > 10;
          case 'lowStock':
            return totalStock > 0 && totalStock <= 10;
          case 'outOfStock':
            return totalStock === 0;
          default:
            return true;
        }
      });
    }
    
    return products;
  });
}
