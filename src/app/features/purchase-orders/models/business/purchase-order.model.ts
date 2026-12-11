import { FactorySummary } from './factory-summary.model';
import { PurchaseOrderDetail } from './purchase-order-detail.model';
import { SupplierSummary } from './supplier-summary.model';

export interface PurchaseOrder {
  id: number;
  orderNo: string;

  supplier: SupplierSummary;
  factory?: FactorySummary;

  orderDate: string;
  deliveryDate?: string;

  currencyCode: string;

  totalQuantity: number;
  totalAmount: number;

  status: string;

  details: PurchaseOrderDetail[];

  audit: {
    createdBy?: string;
    createdAt?: string;
    updatedBy?: string;
    updatedAt?: string;
  };
}