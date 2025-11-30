
import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Category } from '../../models/product.model';

@Component({
  selector: 'app-category-filter',
  templateUrl: './category-filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
})
export class CategoryFilterComponent {
  categories = input.required<Category[]>();
  selectedCategoryId = input.required<string | 'all'>();
  categorySelected = output<string | 'all'>();

  selectCategory(categoryId: string | 'all'): void {
    this.categorySelected.emit(categoryId);
  }
}
