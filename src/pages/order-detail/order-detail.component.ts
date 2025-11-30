import { Component, ChangeDetectionStrategy, inject, input, signal, effect } from '@angular/core';
import { CommonModule, CurrencyPipe, Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { OrderService } from '../../services/order.service';
import { AuthService } from '../../services/auth.service';
import { Order } from '../../models/product.model';

@Component({
  selector: 'app-order-detail',
  templateUrl: './order-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, CurrencyPipe, RouterLink],
})
export class OrderDetailComponent {
  id = input.required<string>();

  private orderService = inject(OrderService);
  private location: Location = inject(Location);
  authService = inject(AuthService);

  order = signal<Order | undefined | null>(undefined); // undefined: loading, null: not found
  orderStatuses: Order['status'][] = ['Processing', 'Accepted', 'Shipped', 'Completed', 'Rejected'];
  
  constructor() {
    effect(async () => {
      const orderId = this.id();
      this.order.set(undefined); // Start loading
      if (orderId) {
        const fetchedOrder = await this.orderService.getOrderById(orderId);
        this.order.set(fetchedOrder ?? null);
      }
    }, { allowSignalWrites: true });
  }

  goBack(): void {
    this.location.back();
  }

  updateStatus(event: Event): void {
    const newStatus = (event.target as HTMLSelectElement).value as Order['status'];
    const orderId = this.order()?.id;
    if (orderId && newStatus) {
      this.orderService.updateOrderStatus(orderId, newStatus);
      // The local signal will be updated by the real-time listener in the service
    }
  }

  getStatusClass(status: Order['status']): string {
    switch (status) {
      case 'Completed': return 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300';
      case 'Shipped': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300';
      case 'Processing': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300';
      case 'Accepted': return 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300';
      case 'Rejected': return 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  }
}