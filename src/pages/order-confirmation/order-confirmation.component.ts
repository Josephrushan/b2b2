import { Component, ChangeDetectionStrategy, inject, input, computed, signal, effect } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { OrderService } from '../../services/order.service';
import { SiteConfigService } from '../../services/site-config.service';
import { Order } from '../../models/product.model';

declare var html2canvas: any;
declare var jspdf: any;

@Component({
  selector: 'app-order-confirmation',
  templateUrl: './order-confirmation.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, CurrencyPipe],
})
export class OrderConfirmationComponent {
  id = input.required<string>();
  private orderService = inject(OrderService);
  siteConfigService = inject(SiteConfigService);

  order = signal<Order | undefined | null>(undefined); // undefined: loading, null: not found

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

  downloadPDF(): void {
    const invoiceContent = document.getElementById('invoice-content');
    if (!invoiceContent) {
      console.error('Invoice content element not found!');
      return;
    }

    const orderId = this.order()?.id || 'invoice';

    html2canvas(invoiceContent, { scale: 2, useCORS: true }).then((canvas: any) => {
      const imgData = canvas.toDataURL('image/png');
      const { jsPDF } = jspdf;
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      
      const ratio = canvasWidth / canvasHeight;
      const imgWidth = pdfWidth;
      const imgHeight = imgWidth / ratio;
      
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position -= pageHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`${orderId}.pdf`);
    });
  }
}
