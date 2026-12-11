export interface PurchaseOrderListResponse {
  readonly purchaseOrderId: number;
  readonly purchaseOrderNo: string;
  readonly projectId: number;
  readonly projectName: string;
  readonly supplierId: number;
  readonly supplierName: string;
  readonly orderDate: string;
  readonly currencyCode: string;
  readonly statusCode: string;
  readonly requestedDeliveryDate: string | null;
}
