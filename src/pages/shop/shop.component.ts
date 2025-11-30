import { Component, ChangeDetectionStrategy, signal, inject, computed } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';

import { CategoryFilterComponent } from '../../components/category-filter/category-filter.component';
import { ProductListComponent } from '../../components/product-list/product-list.component';
import { QuickViewComponent } from '../../components/quick-view/quick-view.component';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';
import { FilterService, StockStatus } from '../../services/filter.service';
import { SiteConfigService } from '../../services/site-config.service';

@Component({
  selector: 'app-shop',
  templateUrl: './shop.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, CategoryFilterComponent, ProductListComponent, CurrencyPipe, QuickViewComponent],
})
export class ShopComponent {
  productService = inject(ProductService);
  filterService = inject(FilterService);
  siteConfigService = inject(SiteConfigService);

  productForQuickView = signal<Product | null>(null);

  // Still needed for the category filter component input
  selectedCategoryId = this.filterService.selectedCategoryId;
  categories = this.productService.categories;

  showFilters = signal(false);

  maxPrice = computed(() => {
    const prices = this.productService.products().map(p => p.salePrice ?? p.price);
    return Math.ceil(Math.max(...prices, 0));
  });

  // This will be used for slider value. When service has null, it will default to maxPrice.
  priceMax = computed(() => this.filterService.priceMax() ?? this.maxPrice());
  stockStatus = this.filterService.stockStatus;

  constructor() {
    if (this.filterService.priceMax() === null) {
      this.filterService.setPriceMax(this.maxPrice());
    }
  }

  onProductQuickView(product: Product): void {
    this.productForQuickView.set(product);
  }

  onCloseQuickView(): void {
    this.productForQuickView.set(null);
  }

  onCategorySelected(categoryId: string | 'all'): void {
    this.filterService.setCategory(categoryId);
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.filterService.setSearchTerm(input.value);
  }

  onPriceChange(event: Event): void {
    const price = Number((event.target as HTMLInputElement).value);
    this.filterService.setPriceMax(price);
  }

  onStockStatusChange(status: StockStatus): void {
    this.filterService.setStockStatus(status);
  }

  resetFilters(): void {
    this.filterService.clearFilters();
    this.filterService.setPriceMax(this.maxPrice());
  }
}
