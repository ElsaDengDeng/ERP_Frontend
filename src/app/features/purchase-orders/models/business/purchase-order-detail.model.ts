export interface PurchaseOrderDetail {
  readonly purchaseOrderId: number;
  readonly purchaseOrderNo: string;

  readonly projectId: number;
  readonly projectName: string;

  readonly supplierId: number;
  readonly supplierName: string;

  readonly orderDate: string;
  readonly currencyCode: string;
  readonly statusCode: string;
  readonly paymentTermCode: string | null | undefined;
  readonly deliveryTermCode: string | null | undefined;
  readonly remarks: string | null | undefined;

  readonly lines: readonly PurchaseOrderLine[];
}

export interface PurchaseOrderLine {
  readonly purchaseOrderDetailId: number;
  readonly lineNo: number;
  readonly productId: number;
  readonly productCode: string;
  readonly productName: string;
  readonly orderedQuantity: number;
  readonly unitCode: string;
  readonly unitPrice: number;
  readonly requestedDeliveryDate: string | null;
  readonly detailRemarks: string | null;
}