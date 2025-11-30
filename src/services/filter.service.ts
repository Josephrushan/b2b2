import { Injectable, signal } from '@angular/core';

export type StockStatus = 'all' | 'inStock' | 'lowStock' | 'outOfStock';

@Injectable({
  providedIn: 'root',
})
export class FilterService {
  selectedCategoryId = signal<string | 'all'>('all');
  searchTerm = signal<string>('');
  priceMax = signal<number | null>(null);
  stockStatus = signal<StockStatus>('all');

  setCategory(categoryId: string | 'all'): void {
    this.selectedCategoryId.set(categoryId);
  }

  setSearchTerm(term: string): void {
    this.searchTerm.set(term.toLowerCase());
  }
  
  setPriceMax(price: number | null): void {
    this.priceMax.set(price);
  }

  setStockStatus(status: StockStatus): void {
    this.stockStatus.set(status);
  }
  
  clearFilters(): void {
    this.selectedCategoryId.set('all');
    this.searchTerm.set('');
    this.priceMax.set(null);
    this.stockStatus.set('all');
  }
}
