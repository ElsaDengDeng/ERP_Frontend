import { PurchaseOrder } from "../business/purchase-order.model";

export interface PurchaseOrderDataContext {
  purchaseOrder: PurchaseOrder;

  referenceData?: {
    statuses?: readonly SelectOption[];
    currencies?: readonly SelectOption[];
  };

  runtime?: {
    mode?: 'VIEW' | 'EDIT' | 'CREATE';
  };
}

export interface SelectOption {
  value: string;
  label: string;
}