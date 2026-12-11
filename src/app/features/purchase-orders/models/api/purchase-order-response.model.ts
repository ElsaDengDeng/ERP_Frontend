import { PurchaseOrderDetailResponse } from './purchase-order-detail-response.model';

export interface PurchaseOrderResponse {
  id: number;

  purchaseOrderNo: string;

  supplierId: number;
  supplierCode?: string | null;
  supplierName: string;

  factoryId?: number | null;
  factoryCode?: string | null;
  factoryName?: string | null;

  orderDate: string;
  deliveryDate?: string | null;

  currencyCode: string;

  totalQuantity: number;
  totalAmount: number;

  status: string;

  createdBy?: string | null;
  createdAt?: string | null;

  updatedBy?: string | null;
  updatedAt?: string | null;

  details: PurchaseOrderDetailResponse[];
}