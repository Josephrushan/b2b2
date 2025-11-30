import { Injectable, signal, inject } from '@angular/core';
import { FirebaseService } from './firebase.service';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export interface PaymentInstructions {
  bankName: string;
  accountName: string;
  accountNumber: string;
  branchCode: string;
}

@Injectable({
  providedIn: 'root'
})
export class SiteConfigService {
  private firebase = inject(FirebaseService);
  private configDocRef = doc(this.firebase.firestore, 'site_config', 'main');

  // --- Signals with default values ---
  heroImageUrl = signal<string>('https://picsum.photos/seed/hero42/1200/400');
  logoUrl = signal<string | null>(null);
  invoiceLogoUrl = signal<string | null>(null);
  theme = signal<'gray' | 'blue' | 'green'>('gray');
  colorMode = signal<'light' | 'dark'>('light');
  whatsappBusinessNumber = signal<string>('15551234567');
  promoBannerImageUrl = signal<string>('https://picsum.photos/seed/vape-hardware/800/400');
  shopPageTitle = signal<string>('Find your smoke device');
  shopPageImageUrl = signal<string | null>(null);
  splashTitle = signal<string>('Welcome to Wholesale<span class="text-primary">Direct</span>');
  splashSubtitle = signal<string>('Your one-stop B2B partner for premium retail products.');
  splashBackgroundType = signal<'image' | 'color'>('image');
  splashBackgroundColor = signal<string>('#1f2937'); // gray-800
  splashSpinnerColor = signal<string | null>(null);

  receiptHeader = signal<string>('**Your Company Name**\n123 Business Rd.\nSuite 100, Business City, 12345');
  receiptFooter = signal<string>('Thank you for your order! If you have any questions, please contact us at support@example.com.');

  onlinePaymentsEnabled = signal<boolean>(false);
  paymentGatewayConfig = signal<{ apiKey: string; secretKey: string }>({ apiKey: '', secretKey: '' });
  paymentInstructions = signal<PaymentInstructions>({ bankName: '', accountName: '', accountNumber: '', branchCode: '' });

  faviconUrl = signal<string | null>(null);
  authLogoUrl = signal<string | null>(null);
  authMessage = signal<string>('B2B Wholesale Customers Only');
  customPrimaryColor = signal<string | null>(null);

  // New splash signals
  splashTitleType = signal<'text' | 'svg'>('text');
  splashTitleSvgUrl = signal<string | null>(null);

  // Invoice text customization
  invoiceTitle = signal<string>('INVOICE');
  invoiceBillToLabel = signal<string>('Bill To');
  invoicePaymentMethodLabel = signal<string>('Payment Method');
  invoiceItemLabel = signal<string>('Item');
  invoiceQuantityLabel = signal<string>('Quantity');
  invoiceUnitPriceLabel = signal<string>('Unit Price');
  invoiceTotalLabel = signal<string>('Total');
  invoiceSubtotalLabel = signal<string>('Subtotal');
  invoiceShippingLabel = signal<string>('Shipping');
  invoiceGrandTotalLabel = signal<string>('Total');
  invoicePaymentInstructionsLabel = signal<string>('Payment Instructions');

  constructor() {
    // Configuration is now loaded via APP_INITIALIZER in index.tsx
  }

  public async loadConfig(): Promise<void> {
    try {
      const docSnap = await getDoc(this.configDocRef);
      if (docSnap.exists()) {
        const config = docSnap.data();
        // Set signals from loaded config, falling back to defaults if a key is missing
        this.heroImageUrl.set(config.heroImageUrl ?? this.heroImageUrl());
        this.logoUrl.set(config.logoUrl ?? this.logoUrl());
        this.invoiceLogoUrl.set(config.invoiceLogoUrl ?? this.invoiceLogoUrl());
        this.theme.set(config.theme ?? this.theme());
        this.colorMode.set(config.colorMode ?? this.colorMode());
        this.whatsappBusinessNumber.set(config.whatsappBusinessNumber ?? this.whatsappBusinessNumber());
        this.promoBannerImageUrl.set(config.promoBannerImageUrl ?? this.promoBannerImageUrl());
        this.shopPageTitle.set(config.shopPageTitle ?? this.shopPageTitle());
        this.shopPageImageUrl.set(config.shopPageImageUrl ?? this.shopPageImageUrl());
        this.splashTitle.set(config.splashTitle ?? this.splashTitle());
        this.splashSubtitle.set(config.splashSubtitle ?? this.splashSubtitle());
        this.splashBackgroundType.set(config.splashBackgroundType ?? this.splashBackgroundType());
        this.splashBackgroundColor.set(config.splashBackgroundColor ?? this.splashBackgroundColor());
        this.splashSpinnerColor.set(config.splashSpinnerColor ?? this.splashSpinnerColor());
        this.receiptHeader.set(config.receiptHeader ?? this.receiptHeader());
        this.receiptFooter.set(config.receiptFooter ?? this.receiptFooter());
        this.onlinePaymentsEnabled.set(config.onlinePaymentsEnabled ?? this.onlinePaymentsEnabled());
        this.paymentGatewayConfig.set(config.paymentGatewayConfig ?? this.paymentGatewayConfig());
        this.paymentInstructions.set(config.paymentInstructions ?? this.paymentInstructions());
        this.faviconUrl.set(config.faviconUrl ?? this.faviconUrl());
        this.authLogoUrl.set(config.authLogoUrl ?? this.authLogoUrl());
        this.authMessage.set(config.authMessage ?? this.authMessage());
        this.customPrimaryColor.set(config.customPrimaryColor ?? this.customPrimaryColor());
        
        this.splashTitleType.set(config.splashTitleType ?? this.splashTitleType());
        this.splashTitleSvgUrl.set(config.splashTitleSvgUrl ?? this.splashTitleSvgUrl());

        this.invoiceTitle.set(config.invoiceTitle ?? this.invoiceTitle());
        this.invoiceBillToLabel.set(config.invoiceBillToLabel ?? this.invoiceBillToLabel());
        this.invoicePaymentMethodLabel.set(config.invoicePaymentMethodLabel ?? this.invoicePaymentMethodLabel());
        this.invoiceItemLabel.set(config.invoiceItemLabel ?? this.invoiceItemLabel());
        this.invoiceQuantityLabel.set(config.invoiceQuantityLabel ?? this.invoiceQuantityLabel());
        this.invoiceUnitPriceLabel.set(config.invoiceUnitPriceLabel ?? this.invoiceUnitPriceLabel());
        this.invoiceTotalLabel.set(config.invoiceTotalLabel ?? this.invoiceTotalLabel());
        this.invoiceSubtotalLabel.set(config.invoiceSubtotalLabel ?? this.invoiceSubtotalLabel());
        this.invoiceShippingLabel.set(config.invoiceShippingLabel ?? this.invoiceShippingLabel());
        this.invoiceGrandTotalLabel.set(config.invoiceGrandTotalLabel ?? this.invoiceGrandTotalLabel());
        this.invoicePaymentInstructionsLabel.set(config.invoicePaymentInstructionsLabel ?? this.invoicePaymentInstructionsLabel());
      }
    } catch (e) {
      console.error("Error loading site config:", e);
    }
  }

  private async saveSetting(data: { [key: string]: any }): Promise<void> {
    try {
      await setDoc(this.configDocRef, data, { merge: true });
    } catch (e) {
      console.error("Error saving site config:", e);
      throw e; // Re-throw the error to be caught by the calling function
    }
  }

  async saveBulkAppearanceSettings(settings: {
    whatsappNumber: string;
    shopTitle: string;
    authMessage: string;
    splashTitle: string;
    splashSubtitle: string;
    splashBackgroundType: 'image' | 'color';
    splashBackgroundColor: string;
    splashTitleType: 'text' | 'svg';
    splashSpinnerColor: string | null;
    shopPageImageUrl: string | null;
  }): Promise<void> {
    this.whatsappBusinessNumber.set(settings.whatsappNumber);
    this.shopPageTitle.set(settings.shopTitle);
    this.authMessage.set(settings.authMessage);
    this.splashTitle.set(settings.splashTitle);
    this.splashSubtitle.set(settings.splashSubtitle);
    this.splashBackgroundType.set(settings.splashBackgroundType);
    this.splashBackgroundColor.set(settings.splashBackgroundColor);
    this.splashTitleType.set(settings.splashTitleType);
    this.splashSpinnerColor.set(settings.splashSpinnerColor);
    this.shopPageImageUrl.set(settings.shopPageImageUrl);

    await this.saveSetting({
      whatsappBusinessNumber: settings.whatsappNumber,
      shopPageTitle: settings.shopTitle,
      authMessage: settings.authMessage,
      splashTitle: settings.splashTitle,
      splashSubtitle: settings.splashSubtitle,
      splashBackgroundType: settings.splashBackgroundType,
      splashBackgroundColor: settings.splashBackgroundColor,
      splashTitleType: settings.splashTitleType,
      splashSpinnerColor: settings.splashSpinnerColor,
      shopPageImageUrl: settings.shopPageImageUrl,
    });
  }

  async setHeroImageUrl(url: string): Promise<void> {
    this.heroImageUrl.set(url);
    await this.saveSetting({ heroImageUrl: url });
  }

  async setLogoUrl(url: string): Promise<void> {
    this.logoUrl.set(url);
    await this.saveSetting({ logoUrl: url });
  }

  async setInvoiceLogoUrl(url: string): Promise<void> {
    this.invoiceLogoUrl.set(url);
    await this.saveSetting({ invoiceLogoUrl: url });
  }

  async setTheme(theme: 'gray' | 'blue' | 'green'): Promise<void> {
    this.customPrimaryColor.set(null); // Reset custom color when a theme is picked
    this.theme.set(theme);
    await this.saveSetting({ theme: theme, customPrimaryColor: null });
  }

  async setColorMode(mode: 'light' | 'dark'): Promise<void> {
    this.colorMode.set(mode);
    await this.saveSetting({ colorMode: mode });
  }
  
  async setWhatsappBusinessNumber(phone: string): Promise<void> {
    this.whatsappBusinessNumber.set(phone);
    await this.saveSetting({ whatsappBusinessNumber: phone });
  }
  
  async setPromoBannerImageUrl(url: string): Promise<void> {
    this.promoBannerImageUrl.set(url);
    await this.saveSetting({ promoBannerImageUrl: url });
  }

  async setShopPageImageUrl(url: string | null): Promise<void> {
    this.shopPageImageUrl.set(url);
    await this.saveSetting({ shopPageImageUrl: url });
  }
  
  async setShopPageTitle(title: string): Promise<void> {
    this.shopPageTitle.set(title);
    await this.saveSetting({ shopPageTitle: title });
  }

  async saveInvoiceAndReceiptSettings(settings: {
    receiptHeader: string;
    receiptFooter: string;
    paymentInstructions: PaymentInstructions;
    invoiceTitle: string;
    invoiceBillToLabel: string;
    invoicePaymentMethodLabel: string;
    invoiceItemLabel: string;
    invoiceQuantityLabel: string;
    invoiceUnitPriceLabel: string;
    invoiceTotalLabel: string;
    invoiceSubtotalLabel: string;
    invoiceShippingLabel: string;
    invoiceGrandTotalLabel: string;
    invoicePaymentInstructionsLabel: string;
  }): Promise<void> {
    this.receiptHeader.set(settings.receiptHeader);
    this.receiptFooter.set(settings.receiptFooter);
    this.paymentInstructions.set(settings.paymentInstructions);
    this.invoiceTitle.set(settings.invoiceTitle);
    this.invoiceBillToLabel.set(settings.invoiceBillToLabel);
    this.invoicePaymentMethodLabel.set(settings.invoicePaymentMethodLabel);
    this.invoiceItemLabel.set(settings.invoiceItemLabel);
    this.invoiceQuantityLabel.set(settings.invoiceQuantityLabel);
    this.invoiceUnitPriceLabel.set(settings.invoiceUnitPriceLabel);
    this.invoiceTotalLabel.set(settings.invoiceTotalLabel);
    this.invoiceSubtotalLabel.set(settings.invoiceSubtotalLabel);
    this.invoiceShippingLabel.set(settings.invoiceShippingLabel);
    this.invoiceGrandTotalLabel.set(settings.invoiceGrandTotalLabel);
    this.invoicePaymentInstructionsLabel.set(settings.invoicePaymentInstructionsLabel);
    
    await this.saveSetting(settings);
  }
  
  async savePaymentGatewayConfig(enabled: boolean, config: { apiKey: string; secretKey: string }): Promise<void> {
    this.onlinePaymentsEnabled.set(enabled);
    this.paymentGatewayConfig.set(config);
    await this.saveSetting({ onlinePaymentsEnabled: enabled, paymentGatewayConfig: config });
  }

  async setFaviconUrl(url: string): Promise<void> {
    this.faviconUrl.set(url);
    await this.saveSetting({ faviconUrl: url });
  }

  async setAuthLogoUrl(url: string): Promise<void> {
    this.authLogoUrl.set(url);
    await this.saveSetting({ authLogoUrl: url });
  }

  async setAuthMessage(message: string): Promise<void> {
    this.authMessage.set(message);
    await this.saveSetting({ authMessage: message });
  }

  async setCustomPrimaryColor(color: string | null): Promise<void> {
    this.customPrimaryColor.set(color);
    await this.saveSetting({ customPrimaryColor: color });
  }

  async setSplashTitleSvgUrl(url: string): Promise<void> {
    this.splashTitleSvgUrl.set(url);
    await this.saveSetting({ splashTitleSvgUrl: url });
  }
}