import { Injectable } from '@angular/core';

import { PurchaseOrderListResponse } from '../models/api/purchase-order-list-response.model';
import { PurchaseOrderListItem } from '../models/business/purchase-order-list-item.model';

@Injectable({ providedIn: 'root' })
export class PurchaseOrderListAdapter {
  fromResponse(response: PurchaseOrderListResponse): PurchaseOrderListItem {
    return {
      purchaseOrderId: response.purchaseOrderId,
      purchaseOrderNo: response.purchaseOrderNo,
      projectId: response.projectId,
      projectName: response.projectName,
      supplierId: response.supplierId,
      supplierName: response.supplierName,
      orderDate: response.orderDate,
      currencyCode: response.currencyCode,
      statusCode: response.statusCode,
      requestedDeliveryDate: response.requestedDeliveryDate,
    };
  }
}
