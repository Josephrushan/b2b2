import { Injectable, signal, inject, effect } from '@angular/core';
import { Order, CartItem, OrderItem } from '../models/product.model';
import { Address } from '../models/account.model';
import { FirebaseService } from './firebase.service';
import { AuthService } from './auth.service';
import { 
  collection, 
  onSnapshot, 
  doc, 
  getDoc, 
  addDoc, 
  updateDoc,
  query,
  where,
  orderBy,
  Unsubscribe
} from 'firebase/firestore';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private firebase = inject(FirebaseService);
  private authService = inject(AuthService);
  private ordersUnsubscribe: Unsubscribe | null = null;

  orders = signal<Order[]>([]);

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      if (this.ordersUnsubscribe) {
        this.ordersUnsubscribe();
      }
      if (user) {
        this.listenToOrders();
      } else {
        this.orders.set([]);
      }
    });
  }

  private listenToOrders(): void {
    const user = this.authService.currentUser();
    if (!user) return;
    
    let q;
    if (this.authService.isAdmin()) {
      // Admin sees all orders
      q = query(collection(this.firebase.firestore, 'orders'), orderBy('date', 'desc'));
    } else {
      // Regular user sees only their orders
      q = query(collection(this.firebase.firestore, 'orders'), where('userId', '==', user.uid), orderBy('date', 'desc'));
    }
    
    this.ordersUnsubscribe = onSnapshot(q, (querySnapshot) => {
      const orders: Order[] = [];
      querySnapshot.forEach((doc) => {
        orders.push({ id: doc.id, ...doc.data() } as Order);
      });
      this.orders.set(orders);
    });
  }

  async addOrder(items: CartItem[], total: number, shippingAddress: Address, paymentMethod: Order['paymentMethod']): Promise<string> {
    const user = this.authService.currentUser();
    if (!user) throw new Error('User not authenticated to place order');

    const orderItems: OrderItem[] = items.map(cartItem => ({
      productId: cartItem.product.id ?? '',
      variantId: cartItem.variant.id,
      name: cartItem.product.name,
      variantName: cartItem.variant.name,
      imageUrl: cartItem.variant.imageUrl,
      price: cartItem.variant.price ?? cartItem.product.salePrice ?? cartItem.product.price,
      costPrice: cartItem.variant.costPrice ?? 0,
      unit: cartItem.product.unit,
      quantity: cartItem.quantity,
    }));

    const newOrder: Omit<Order, 'id'> = {
      userId: user.uid,
      userEmail: user.email ?? 'N/A',
      date: new Date().toISOString().split('T')[0],
      items: orderItems,
      total,
      status: 'Processing',
      shippingAddress,
      paymentMethod
    };
    
    const docRef = await addDoc(collection(this.firebase.firestore, 'orders'), newOrder);
    return docRef.id;
  }

  async getOrderById(id: string): Promise<Order | undefined> {
    const docRef = doc(this.firebase.firestore, 'orders', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as Order;
    }
    return undefined;
  }

  async updateOrderStatus(orderId: string, status: Order['status']): Promise<void> {
    const docRef = doc(this.firebase.firestore, 'orders', orderId);
    await updateDoc(docRef, { status });
  }
}