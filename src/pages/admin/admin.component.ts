import { Component, ChangeDetectionStrategy, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { OrderService } from '../../services/order.service';
import { SiteConfigService, PaymentInstructions } from '../../services/site-config.service';
import { ToastService } from '../../services/toast.service';
import { Product, ProductVariant } from '../../models/product.model';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin',
  templateUrl: './admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, CurrencyPipe],
})
export class AdminComponent implements OnInit {
  productService = inject(ProductService);
  siteConfigService = inject(SiteConfigService);
  orderService = inject(OrderService);
  authService = inject(AuthService);
  private toastService = inject(ToastService);
  private fb: FormBuilder = inject(FormBuilder);

  activeTab = signal<'dashboard' | 'reports' | 'invoicing' | 'appearance'>('dashboard');

  showNewProductForm = signal(false);
  newCategoryName = signal('');
  
  editingProduct = signal<Product | null>(null);
  
  newProductImagePreview = signal<string | null>(null);
  editProductImagePreview = signal<string | null>(null);
  invoiceLogoPreview = signal<string | null>(this.siteConfigService.invoiceLogoUrl());

  customPrimaryColor = signal<string | null>(null);

  // Form states
  isSavingAppearance = signal(false);
  isSavingNewProduct = signal(false);

  // Forms for settings
  invoicingForm!: FormGroup;
  appearanceForm!: FormGroup;

  // Filters
  filterCategory = signal<string>('all');
  filterPriceMax = signal<number>(0);
  filterStockStatus = signal<'all' | 'inStock' | 'lowStock' | 'outOfStock'>('all');

  // Reporting Signals
  reportMetrics = computed(() => {
    const completedOrders = this.orderService.orders().filter(o => o.status === 'Completed');
    const totalRevenue = completedOrders.reduce((acc, order) => acc + order.total, 0);
    const totalProfit = completedOrders.reduce((acc, order) => {
      const orderProfit = order.items.reduce((itemAcc, item) => itemAcc + ((item.price - item.costPrice) * item.quantity), 0);
      return acc + orderProfit;
    }, 0);
    const averageOrderValue = completedOrders.length > 0 ? totalRevenue / completedOrders.length : 0;

    return { totalRevenue, totalProfit, averageOrderValue, totalOrders: completedOrders.length };
  });

  topProducts = computed(() => {
    const productSales: { [key: string]: { name: string; imageUrl: string; quantity: number; revenue: number; profit: number } } = {};

    this.orderService.orders().filter(o => o.status === 'Completed').forEach(order => {
      order.items.forEach(item => {
        if (!productSales[item.productId]) {
          productSales[item.productId] = { name: item.name, imageUrl: item.imageUrl, quantity: 0, revenue: 0, profit: 0 };
        }
        productSales[item.productId].quantity += item.quantity;
        productSales[item.productId].revenue += item.price * item.quantity;
        productSales[item.productId].profit += (item.price - item.costPrice) * item.quantity;
      });
    });

    const allProducts = Object.values(productSales);
    const byRevenue = [...allProducts].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
    const byProfit = [...allProducts].sort((a, b) => b.profit - a.profit).slice(0, 5);

    return { byRevenue, byProfit };
  });

  lowStockItems = computed(() => {
    return this.productService.products()
      .flatMap(p => p.variants.map(v => ({ ...v, productName: p.name, productId: p.id })))
      .filter(v => v.stock > 0 && v.stock <= 10)
      .sort((a, b) => a.stock - b.stock);
  });


  maxPrice = computed(() => {
    const prices = this.productService.products().map(p => p.price);
    return Math.ceil(Math.max(...prices, 0));
  });

  filteredProducts = computed(() => {
    const category = this.filterCategory();
    const priceMax = this.filterPriceMax();
    const stockStatus = this.filterStockStatus();

    return this.productService.products().filter(product => {
      const categoryMatch = category === 'all' || product.categoryId === category;
      const priceMatch = product.price <= priceMax;
      const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
      const stockMatch = (() => {
        switch (stockStatus) {
          case 'inStock':
            return totalStock > 10;
          case 'lowStock':
            return totalStock > 0 && totalStock <= 10;
          case 'outOfStock':
            return totalStock === 0;
          default: // 'all'
            return true;
        }
      })();
      return categoryMatch && priceMatch && stockMatch;
    });
  });

  newProductForm = this.fb.group({
    name: ['', Validators.required],
    description: ['', Validators.required],
    categoryId: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(0.01)]],
    salePrice: [null as number | null],
    unit: ['case' as Product['unit'], Validators.required],
    imageUrl: ['', Validators.required],
    stock: [0, [Validators.required, Validators.min(0)]],
    costPrice: [0, [Validators.required, Validators.min(0)]],
  });

  editProductForm = this.fb.group({
    id: [''],
    name: ['', Validators.required],
    description: ['', Validators.required],
    categoryId: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(0.01)]],
    salePrice: [null as number | null],
    unit: ['case' as Product['unit'], Validators.required],
    imageUrl: ['', Validators.required],
    stock: [0, [Validators.required, Validators.min(0)]],
    costPrice: [0, [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    if (this.authService.isRestrictedAdmin()) {
      this.activeTab.set('dashboard');
    }
    this.customPrimaryColor.set(this.siteConfigService.customPrimaryColor());

    // Set initial max price for filter
    this.filterPriceMax.set(this.maxPrice());
    
    // Init Invoicing Form
    this.invoicingForm = this.fb.group({
      receiptHeader: [this.siteConfigService.receiptHeader()],
      receiptFooter: [this.siteConfigService.receiptFooter()],
      bankName: [this.siteConfigService.paymentInstructions().bankName],
      accountName: [this.siteConfigService.paymentInstructions().accountName],
      accountNumber: [this.siteConfigService.paymentInstructions().accountNumber],
      branchCode: [this.siteConfigService.paymentInstructions().branchCode],
      onlinePaymentsEnabled: [this.siteConfigService.onlinePaymentsEnabled()],
      apiKey: [this.siteConfigService.paymentGatewayConfig().apiKey],
      secretKey: [this.siteConfigService.paymentGatewayConfig().secretKey],
      // Invoice Labels
      invoiceTitle: [this.siteConfigService.invoiceTitle()],
      invoiceBillToLabel: [this.siteConfigService.invoiceBillToLabel()],
      invoicePaymentMethodLabel: [this.siteConfigService.invoicePaymentMethodLabel()],
      invoiceItemLabel: [this.siteConfigService.invoiceItemLabel()],
      invoiceQuantityLabel: [this.siteConfigService.invoiceQuantityLabel()],
      invoiceUnitPriceLabel: [this.siteConfigService.invoiceUnitPriceLabel()],
      invoiceTotalLabel: [this.siteConfigService.invoiceTotalLabel()],
      invoiceSubtotalLabel: [this.siteConfigService.invoiceSubtotalLabel()],
      invoiceShippingLabel: [this.siteConfigService.invoiceShippingLabel()],
      invoiceGrandTotalLabel: [this.siteConfigService.invoiceGrandTotalLabel()],
      invoicePaymentInstructionsLabel: [this.siteConfigService.invoicePaymentInstructionsLabel()],
    });

    const onlinePaymentsEnabledCtrl = this.invoicingForm.get('onlinePaymentsEnabled');
    const apiKeyCtrl = this.invoicingForm.get('apiKey');
    const secretKeyCtrl = this.invoicingForm.get('secretKey');

    const updateValidators = (enabled: boolean | null) => {
      if (enabled) {
        apiKeyCtrl?.setValidators([Validators.required]);
        secretKeyCtrl?.setValidators([Validators.required]);
      } else {
        apiKeyCtrl?.clearValidators();
        secretKeyCtrl?.clearValidators();
      }
      apiKeyCtrl?.updateValueAndValidity();
      secretKeyCtrl?.updateValueAndValidity();
    };
    
    updateValidators(onlinePaymentsEnabledCtrl?.value);
    onlinePaymentsEnabledCtrl?.valueChanges.subscribe(updateValidators);
    
    // Init Appearance Form
    this.appearanceForm = this.fb.group({
      whatsappNumber: [this.siteConfigService.whatsappBusinessNumber()],
      shopTitle: [this.siteConfigService.shopPageTitle().replace(/<br>/g, '\n')],
      shopPageImageUrl: [this.siteConfigService.shopPageImageUrl()],
      authMessage: [this.siteConfigService.authMessage()],
      splashTitle: [this.siteConfigService.splashTitle().replace(/<br>/g, '\n')],
      splashSubtitle: [this.siteConfigService.splashSubtitle()],
      splashBackgroundType: [this.siteConfigService.splashBackgroundType()],
      splashBackgroundColor: [this.siteConfigService.splashBackgroundColor()],
      splashSpinnerColor: [this.siteConfigService.splashSpinnerColor()],
      splashTitleType: [this.siteConfigService.splashTitleType()],
    });
  }

  setActiveTab(tab: 'dashboard' | 'reports' | 'invoicing' | 'appearance'): void {
    if (this.authService.isRestrictedAdmin() && (tab === 'invoicing' || tab === 'appearance')) {
      return;
    }
    this.activeTab.set(tab);
  }

  onFileSelected(event: Event, target: 'product' | 'hero' | 'editProduct' | 'logo' | 'invoiceLogo' | 'promoBanner' | 'favicon' | 'authLogo' | 'splashTitleSvg' | 'shopPageImage'): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      switch(target) {
        case 'hero':
          this.siteConfigService.setHeroImageUrl(result);
          break;
        case 'logo':
          this.siteConfigService.setLogoUrl(result);
          break;
        case 'invoiceLogo':
          this.invoiceLogoPreview.set(result);
          this.siteConfigService.setInvoiceLogoUrl(result);
          break;
        case 'product':
          this.newProductImagePreview.set(result);
          this.newProductForm.patchValue({ imageUrl: result });
          break;
        case 'editProduct':
          this.editProductImagePreview.set(result);
          this.editProductForm.patchValue({ imageUrl: result });
          break;
        case 'promoBanner':
          this.siteConfigService.setPromoBannerImageUrl(result);
          break;
        case 'shopPageImage':
            this.siteConfigService.setShopPageImageUrl(result);
            break;
        case 'favicon':
          this.siteConfigService.setFaviconUrl(result);
          break;
        case 'authLogo':
          this.siteConfigService.setAuthLogoUrl(result);
          break;
        case 'splashTitleSvg':
          this.siteConfigService.setSplashTitleSvgUrl(result);
          break;
      }
    };
    reader.readAsDataURL(file);
    (event.target as HTMLInputElement).value = '';
  }
  
  addCategory(): void {
    this.productService.addCategory(this.newCategoryName());
    this.newCategoryName.set('');
  }

  deleteCategory(categoryId: string): void {
    if (confirm('Are you sure you want to delete this category? This cannot be undone.')) {
        this.productService.deleteCategory(categoryId);
    }
  }

  deleteProduct(productId: string): void {
    if (confirm('Are you sure you want to delete this product? This cannot be undone.')) {
      this.productService.deleteProduct(productId);
    }
  }

  async submitNewProduct(): Promise<void> {
    if (this.newProductForm.invalid) return;
    
    this.isSavingNewProduct.set(true);
    const formValue = this.newProductForm.value;
    const newProductData: Omit<Product, 'id' | 'salePrice'> & { salePrice?: number } = {
      name: formValue.name ?? '',
      description: formValue.description ?? '',
      categoryId: formValue.categoryId ?? '',
      price: formValue.price ?? 0,
      unit: formValue.unit ?? 'case',
      variants: [
        {
          id: `v${Date.now()}`,
          name: 'Standard',
          imageUrl: formValue.imageUrl ?? '',
          stock: formValue.stock ?? 0,
          costPrice: formValue.costPrice ?? 0
        }
      ]
    };

    if (formValue.salePrice) {
      newProductData.salePrice = formValue.salePrice;
    }

    try {
      await this.productService.addProduct(newProductData);
      this.toastService.show('Product added successfully!', 'success');
      this.resetNewProductForm();
    } catch (e) {
      console.error("Failed to add new product", e);
      this.toastService.show('Failed to add product.', 'error');
    } finally {
      this.isSavingNewProduct.set(false);
    }
  }
  
  toggleNewProductForm(): void {
    this.showNewProductForm.update(v => !v);
    if (!this.showNewProductForm()) this.resetNewProductForm();
  }

  resetNewProductForm(): void {
    this.newProductForm.reset({ unit: 'case', price: 0, stock: 0, costPrice: 0 });
    this.newProductImagePreview.set(null);
    this.showNewProductForm.set(false);
  }

  startEditing(product: Product): void {
    this.editingProduct.set(product);
    // Gracefully handle products with no variants
    const firstVariant = product.variants.length > 0 ? product.variants[0] : null;

    this.editProductForm.patchValue({
      id: product.id,
      name: product.name,
      description: product.description,
      categoryId: product.categoryId,
      price: product.price,
      salePrice: product.salePrice ?? null,
      unit: product.unit,
      imageUrl: firstVariant?.imageUrl || '',
      stock: firstVariant?.stock || 0,
      costPrice: firstVariant?.costPrice || 0,
    });
    
    this.editProductImagePreview.set(firstVariant?.imageUrl || null);
  }

  saveEdit(): void {
    if (this.editProductForm.invalid) return;
    
    const formValue = this.editProductForm.getRawValue();
    const originalProduct = this.editingProduct();
    if (!originalProduct) {
      return;
    }

    let updatedVariants = originalProduct.variants.map((v, i) => {
        if (i === 0) { // UI only supports editing the first variant
          return {
            ...v,
            imageUrl: formValue.imageUrl,
            stock: formValue.stock,
            costPrice: formValue.costPrice,
          };
        }
        return v;
    });

    if (updatedVariants.length === 0) {
      updatedVariants.push({
        id: `v${Date.now()}`,
        name: 'Standard',
        imageUrl: formValue.imageUrl,
        stock: formValue.stock,
        costPrice: formValue.costPrice,
      });
    }

    const updatedProduct: Product = {
      ...originalProduct,
      name: formValue.name,
      description: formValue.description,
      categoryId: formValue.categoryId,
      price: formValue.price,
      unit: formValue.unit,
      variants: updatedVariants
    };
    
    if (formValue.salePrice) {
      updatedProduct.salePrice = formValue.salePrice;
    } else {
      delete (updatedProduct as Partial<Product>).salePrice;
    }
    
    this.productService.updateProduct(updatedProduct);
    this.toastService.show('Product updated successfully!', 'success');
    this.cancelEditing();
  }

  cancelEditing(): void {
    this.editingProduct.set(null);
    this.editProductImagePreview.set(null);
    this.editProductForm.reset();
  }
  
  updateStock(productId: string, variantId: string, event: Event): void {
    const newStock = parseInt((event.target as HTMLInputElement).value, 10);
    if (!isNaN(newStock) && newStock >= 0) {
      this.productService.updateVariantStock(productId, variantId, newStock);
    }
  }

  saveInvoicingSettings(): void {
    if (this.invoicingForm.invalid) {
      this.invoicingForm.markAllAsTouched();
      return;
    };

    const formValue = this.invoicingForm.value;
    
    const instructions: PaymentInstructions = {
        bankName: formValue.bankName,
        accountName: formValue.accountName,
        accountNumber: formValue.accountNumber,
        branchCode: formValue.branchCode,
    };

    this.siteConfigService.saveInvoiceAndReceiptSettings({
      receiptHeader: formValue.receiptHeader,
      receiptFooter: formValue.receiptFooter,
      paymentInstructions: instructions,
      invoiceTitle: formValue.invoiceTitle,
      invoiceBillToLabel: formValue.invoiceBillToLabel,
      invoicePaymentMethodLabel: formValue.invoicePaymentMethodLabel,
      invoiceItemLabel: formValue.invoiceItemLabel,
      invoiceQuantityLabel: formValue.invoiceQuantityLabel,
      invoiceUnitPriceLabel: formValue.invoiceUnitPriceLabel,
      invoiceTotalLabel: formValue.invoiceTotalLabel,
      invoiceSubtotalLabel: formValue.invoiceSubtotalLabel,
      invoiceShippingLabel: formValue.invoiceShippingLabel,
      invoiceGrandTotalLabel: formValue.invoiceGrandTotalLabel,
      invoicePaymentInstructionsLabel: formValue.invoicePaymentInstructionsLabel,
    });
    
    this.siteConfigService.savePaymentGatewayConfig(formValue.onlinePaymentsEnabled, {
        apiKey: formValue.apiKey,
        secretKey: formValue.secretKey,
    });
    
    this.toastService.show('Invoicing & Payment settings saved!', 'success');
  }
  
  async saveAppearanceSettings(): Promise<void> {
    if (this.appearanceForm.invalid) {
      this.appearanceForm.markAllAsTouched();
      return;
    }
    
    this.isSavingAppearance.set(true);

    try {
      const formValue = this.appearanceForm.value;
      await this.siteConfigService.saveBulkAppearanceSettings({
        whatsappNumber: formValue.whatsappNumber,
        shopTitle: formValue.shopTitle.replace(/\n/g, '<br>'),
        authMessage: formValue.authMessage,
        splashTitle: formValue.splashTitle.replace(/\n/g, '<br>'),
        splashSubtitle: formValue.splashSubtitle,
        splashBackgroundType: formValue.splashBackgroundType,
        splashBackgroundColor: formValue.splashBackgroundColor,
        splashSpinnerColor: formValue.splashSpinnerColor || null,
        splashTitleType: formValue.splashTitleType,
        shopPageImageUrl: this.siteConfigService.shopPageImageUrl(),
      });
      this.toastService.show('Appearance settings saved successfully!', 'success');
    } catch (error) {
      console.error("Error saving appearance settings", error);
      this.toastService.show('Failed to save settings. Please try again.', 'error');
    } finally {
      this.isSavingAppearance.set(false);
    }
  }

  setTheme(theme: 'gray' | 'blue' | 'green'): void {
    this.customPrimaryColor.set(null);
    this.siteConfigService.setTheme(theme);
  }

  setColorMode(mode: 'light' | 'dark'): void {
    this.siteConfigService.setColorMode(mode);
  }

  onColorChange(event: Event): void {
    const color = (event.target as HTMLInputElement).value;
    this.customPrimaryColor.set(color);
    this.siteConfigService.setCustomPrimaryColor(color);
  }

  clearCustomColor(): void {
    this.customPrimaryColor.set(null);
    this.siteConfigService.setCustomPrimaryColor(null);
  }

  // Filter handlers
  onCategoryFilterChange(event: Event): void {
    this.filterCategory.set((event.target as HTMLSelectElement).value);
  }

  onPriceFilterChange(event: Event): void {
    this.filterPriceMax.set(Number((event.target as HTMLInputElement).value));
  }

  setStockFilter(status: 'all' | 'inStock' | 'lowStock' | 'outOfStock'): void {
    this.filterStockStatus.set(status);
  }

  resetFilters(): void {
    this.filterCategory.set('all');
    this.filterPriceMax.set(this.maxPrice());
    this.filterStockStatus.set('all');
  }

  calculateTotalStock(product: Product): number {
    return product.variants.reduce((acc, v) => acc + v.stock, 0);
  }

  calculateMargin(variant: ProductVariant | undefined, product: Product): number | null {
    if (!variant) return null;
    const cost = variant.costPrice;
    if (cost === undefined || cost === null || cost <= 0) return null;
    const price = variant.price ?? product.salePrice ?? product.price;
    if (price <= 0) return null;
    return ((price - cost) / price) * 100;
  }
}