export interface PurchaseOrderDetailResponse {
  readonly purchaseOrderId: number;
  readonly purchaseOrderNo: string;

  readonly projectId: number;
  readonly projectName: string;

  readonly supplierId: number;
  readonly supplierName: string;

  readonly orderDate: string;
  readonly currencyCode: string;
  readonly status: string;

  readonly paymentTermCode?: string | null;
  readonly deliveryTermCode?: string | null;

  readonly remarks?: string | null;

  readonly details: PurchaseOrderLineResponse[];
}

export interface PurchaseOrderLineResponse {
  readonly purchaseOrderDetailId: number;
  readonly lineNo: number;
  readonly productId: number;
  readonly productCode: string;
  readonly productName: string;

  readonly orderedQuantity: number;
  readonly unitCode: string;
  readonly unitPrice: number;
  readonly requestedDeliveryDate: string | null;
  readonly remarks: string | null;
}