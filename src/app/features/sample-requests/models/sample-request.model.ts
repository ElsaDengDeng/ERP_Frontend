export interface SampleRequestDetail {
  readonly id: number;
  readonly lineNo: number;

  readonly productId: number;
  readonly productCode: string;
  readonly productName: string;

  readonly requestQuantity: number;
  readonly sampleQuantity: number;
  readonly unitCode: string;

  readonly targetUnitPrice: number | null;
  readonly specification: string | null;
}

export interface SampleRequest {
  readonly id: number;
  readonly requestNo: string;

  readonly projectId: number;
  readonly projectName: string;

  readonly supplierId: number;
  readonly supplierName: string;

  readonly requestDate: string;
  readonly dueDate: string | null;
  readonly typeCode: string | null;
  readonly statusCode: string;
  readonly remarks: string | null;

  readonly details: readonly SampleRequestDetail[];
}

export interface PurchaseOrderFromSampleRequest {
  readonly sampleRequestId: number;
  readonly purchaseOrderNo: string;
  readonly orderDate: string;
  readonly currencyCode: string;

  readonly paymentTermCode: string | null;
  readonly deliveryTermCode: string | null;
  readonly remarks: string | null;

  readonly details: readonly {
    readonly lineNo: number;
    readonly sampleRequestDetailId: number;
    readonly orderedQuantity: number;
    readonly unitPrice: number;
    readonly requestedDeliveryDate: string | null;
    readonly remarks: string | null;
  }[];
}

export interface SampleRequestListItem {
  readonly id: number;
  readonly requestNo: string;
  readonly projectName: string;
  readonly supplierName: string;
  readonly requestDate: string;
  readonly dueDate: string | null;
  readonly statusCode: string;
}

