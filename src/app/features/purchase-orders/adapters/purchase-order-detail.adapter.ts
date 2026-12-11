import { Injectable } from "@angular/core";
import { PurchaseOrderDetailResponse } from "../models/api/purchase-order-detail-response.model";
import { PurchaseOrderDetail } from "../models/business/purchase-order-detail.model";

@Injectable({ providedIn: 'root' })
export class PurchaseOrderDetailAdapter {
  fromResponse(
    response: PurchaseOrderDetailResponse,
  ): PurchaseOrderDetail {
    return {
      purchaseOrderId: response.purchaseOrderId,
      purchaseOrderNo: response.purchaseOrderNo,

      projectId: response.projectId,
      projectName: response.projectName,

      supplierId: response.supplierId,
      supplierName: response.supplierName,

      orderDate: response.orderDate,
      currencyCode: response.currencyCode,
      statusCode: response.status,
      paymentTermCode: response.paymentTermCode,
      deliveryTermCode: response.deliveryTermCode,
      remarks: response.remarks,

      lines: response.details.map((line) => ({
        purchaseOrderDetailId: line.purchaseOrderDetailId,
        lineNo: line.lineNo,

        productId: line.productId,
        productCode: line.productCode,
        productName: line.productName,

        orderedQuantity: line.orderedQuantity,
        unitCode: line.unitCode,
        unitPrice: line.unitPrice,
        requestedDeliveryDate: line.requestedDeliveryDate,
        detailRemarks: line.remarks,
      })),
    };
  }
}