import { Address } from './account.model';

export interface Category {
  id?: string;
  name: string;
}

export interface ProductVariant {
  id: string;
  name: string; // e.g. "Red", "Blue", "Pack of 10"
  imageUrl: string;
  stock: number;
  costPrice?: number; // Price wholesaler pays for the product
  price?: number; // Overrides product's base price if set
}

export interface Product {
  id?: string;
  name: string;
  description: string;
  categoryId: string;
  variants: ProductVariant[];
  price: number; // Base price per case/box
  salePrice?: number;
  unit: 'case' | 'box' | 'display';
}

export interface CartItem {
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  variantId: string;
  name: string;
  variantName: string;
  imageUrl: string;
  price: number; // Price per unit at time of order
  costPrice: number; // Cost per unit at time of order
  unit: 'case' | 'box' | 'display';
  quantity: number;
}

export interface Order {
  id?: string;
  userId: string;
  date: string;
  items: OrderItem[];
  total: number;
  status: 'Completed' | 'Shipped' | 'Processing' | 'Accepted' | 'Rejected';
  shippingAddress: Address;
  userEmail: string;
  paymentMethod: 'invoice' | 'ach' | 'card';
}
