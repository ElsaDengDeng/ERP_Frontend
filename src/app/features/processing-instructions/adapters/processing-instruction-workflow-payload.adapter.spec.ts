import { TestBed } from '@angular/core/testing';

import { ProcessingInstructionWorkflowPayloadAdapter } from
  './processing-instruction-workflow-payload.adapter';

describe('ProcessingInstructionWorkflowPayloadAdapter', () => {
  it('Workflowが要求するprocessingInstructionRequestを生成する', () => {
    const adapter = TestBed.inject(
      ProcessingInstructionWorkflowPayloadAdapter,
    );

    const payload = adapter.toPayload({
      sourcePurchaseOrder: {
        purchaseOrderId: 1,
        purchaseOrderNo: 'PO-0001',
        supplierName: 'Supplier',
      },
      processingInstruction: {
        instructionNo: 'PI-0001',
        purchaseOrderId: 1,
        factoryId: 2,
        instructionDate: '2026-09-29',
        plannedStartDate: '2026-10-01',
        plannedEndDate: '2026-10-02',
        remarks: 'test',
        details: [{
          lineNo: 1,
          purchaseOrderDetailId: 100,
          productCode: 'PRODUCT-1',
          productName: 'Product 1',
          processCode: 'CUT',
          instructionQuantity: 5,
          unitCode: 'PCS',
          specification: 'spec',
        }],
      },
      options: { factoryIds: [] },
    });

    expect(payload).toEqual({
      processingInstructionRequest: {
        instructionNo: 'PI-0001',
        purchaseOrderId: 1,
        factoryId: 2,
        instructionDate: '2026-09-29',
        plannedStartDate: '2026-10-01',
        plannedEndDate: '2026-10-02',
        remarks: 'test',
        details: [{
          lineNo: 1,
          purchaseOrderDetailId: 100,
          processCode: 'CUT',
          instructionQuantity: 5,
          unitCode: 'PCS',
          specification: 'spec',
        }],
      },
    });
  });
});
