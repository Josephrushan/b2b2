import { Injectable, signal, inject } from '@angular/core';
import { Product, Category, ProductVariant } from '../models/product.model';
import { FirebaseService } from './firebase.service';
import { 
  collection, 
  onSnapshot, 
  doc, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  query,
  DocumentData,
  QueryDocumentSnapshot
} from 'firebase/firestore';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private firebase = inject(FirebaseService);

  private categoriesSignal = signal<Category[]>([]);
  private productsSignal = signal<Product[]>([]);
  
  products = this.productsSignal.asReadonly();
  categories = this.categoriesSignal.asReadonly();

  constructor() {
    this.listenToProducts();
    this.listenToCategories();
  }

  private listenToProducts(): void {
    const q = query(collection(this.firebase.firestore, 'products'));
    onSnapshot(q, (querySnapshot) => {
      const products: Product[] = [];
      querySnapshot.forEach((doc: QueryDocumentSnapshot<DocumentData>) => {
        products.push({ id: doc.id, ...doc.data() } as Product);
      });
      this.productsSignal.set(products);
    }, (error) => {
      console.error("Firestore product listener error: ", error);
    });
  }

  private listenToCategories(): void {
    const q = query(collection(this.firebase.firestore, 'categories'));
    onSnapshot(q, (querySnapshot) => {
      const categories: Category[] = [];
      querySnapshot.forEach((doc: QueryDocumentSnapshot<DocumentData>) => {
        categories.push({ id: doc.id, ...doc.data() } as Category);
      });
      this.categoriesSignal.set(categories);
    }, (error) => {
      console.error("Firestore category listener error: ", error);
    });
  }

  async getProductById(id: string): Promise<Product | undefined> {
    const docRef = doc(this.firebase.firestore, 'products', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as Product;
    }
    return undefined;
  }
  
  getProductVariantById(productId: string, variantId: string): ProductVariant | undefined {
    const product = this.productsSignal().find(p => p.id === productId);
    return product?.variants.find(v => v.id === variantId);
  }

  async getCategoryById(categoryId: string): Promise<Category | undefined> {
     const docRef = doc(this.firebase.firestore, 'categories', categoryId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as Category;
    }
    return undefined;
  }

  async addProduct(product: Omit<Product, 'id'>): Promise<void> {
    await addDoc(collection(this.firebase.firestore, 'products'), product);
  }
  
  async updateProduct(updatedProduct: Product): Promise<void> {
    if (!updatedProduct.id) return;
    const docRef = doc(this.firebase.firestore, 'products', updatedProduct.id);
    const { id, ...productData } = updatedProduct;
    await updateDoc(docRef, productData);
  }

  async updateVariantStock(productId: string, variantId: string, newStock: number): Promise<void> {
    const product = this.productsSignal().find(p => p.id === productId);
    if (!product || !product.id) return;

    const updatedVariants = product.variants.map(v => 
      v.id === variantId ? { ...v, stock: newStock } : v
    );

    const docRef = doc(this.firebase.firestore, 'products', product.id);
    await updateDoc(docRef, { variants: updatedVariants });
  }

  async deleteProduct(productId: string): Promise<void> {
    await deleteDoc(doc(this.firebase.firestore, 'products', productId));
  }
  
  async addCategory(name: string): Promise<void> {
    if (!name || this.categoriesSignal().some(c => c.name.toLowerCase() === name.toLowerCase())) {
        return;
    }
    const newCategory: Category = {
        id: name.toLowerCase().replace(/\s+/g, '-'),
        name: name
    };
    await addDoc(collection(this.firebase.firestore, 'categories'), { name: newCategory.name });
  }

  async deleteCategory(categoryId: string): Promise<void> {
    // Note: This doesn't handle products associated with the deleted category.
    // In a real app, you'd need logic for this (e.g., reassign products or prevent deletion).
    await deleteDoc(doc(this.firebase.firestore, 'categories', categoryId));
  }
}