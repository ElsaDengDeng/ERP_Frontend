import { Injectable } from '@angular/core';

import { ProcessingInstructionDraftResponse } from
  '../models/api/processing-instruction-draft-response.model';
import { ProcessingInstructionCreateDataContext } from
  '../models/view/processing-instruction-create-data-context';

@Injectable({ providedIn: 'root' })
export class ProcessingInstructionCreateAdapter {
  fromResponse(
    response: ProcessingInstructionDraftResponse,
  ): ProcessingInstructionCreateDataContext {
    return {
      sourcePurchaseOrder: {
        purchaseOrderId:
          response.sourcePurchaseOrder
            .purchaseOrderId,
        purchaseOrderNo:
          response.sourcePurchaseOrder
            .purchaseOrderNo,
        supplierName:
          response.sourcePurchaseOrder
            .supplierName,
      },

      processingInstruction: {
        instructionNo:
          response.draft.instructionNo ?? '',
        purchaseOrderId:
          response.draft.purchaseOrderId,
        factoryId:
          response.draft.factoryId,
        instructionDate:
          response.draft.instructionDate,
        plannedStartDate:
          response.draft.plannedStartDate,
        plannedEndDate:
          response.draft.plannedEndDate,
        remarks:
          response.draft.remarks,
        details:
          response.draft.details.map(
            (line) => ({
              lineNo: line.lineNo,
              purchaseOrderDetailId:
                line.purchaseOrderDetailId,
              productCode:
                line.productCode,
              productName:
                line.productName,
              processCode:
                line.processCode ?? '',
              instructionQuantity:
                line.instructionQuantity,
              unitCode:
                line.unitCode,
              specification:
                line.specification,
            }),
          ),
      },

      options: {
        factoryIds: response.factoryOptions,
      },
    };
  }
}