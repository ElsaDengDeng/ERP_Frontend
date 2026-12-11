import { PurchaseOrderDetail } from "../business/purchase-order-detail.model";

export interface PurchaseOrderDetailDataContext {
  readonly purchaseOrder: PurchaseOrderDetail;

  readonly runtime: {
    readonly mode: 'VIEW' | 'EDIT';
  };
}