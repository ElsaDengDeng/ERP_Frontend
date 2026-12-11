import { TestBed } from '@angular/core/testing';

import { PurchaseOrderListResponse } from '../models/api/purchase-order-list-response.model';
import { PurchaseOrderListAdapter } from './purchase-order-list.adapter';

describe('PurchaseOrderListAdapter', () => {
  it('maps an API response to immutable business data', () => {
    const adapter = TestBed.inject(PurchaseOrderListAdapter);
    const response: PurchaseOrderListResponse = {
      purchaseOrderId: 1,
      purchaseOrderNo: 'PO-001',
      projectId: 10,
      projectName: '秋冬コレクション',
      supplierId: 20,
      supplierName: '青山商事',
      orderDate: '2026-09-16',
      currencyCode: 'JPY',
      statusCode: 'ORDER_CREATED',
      requestedDeliveryDate: null,
    };

    expect(adapter.fromResponse(response)).toEqual(response);
  });
});
