import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { PurchaseOrderApiService } from
  '../../../core/api/purchase-order-api.service';
import { MetadataService } from
  '../../../metadata/services/metadata.service';
import { WorkflowService } from
  '../../../workflow/services/workflow.service';
import { PurchaseOrderDetailAdapter } from
  '../adapters/purchase-order-detail.adapter';
import { LayoutTreeBuilderService } from
  '../../../metadata/services/layout-tree-builder.service';
import {
  createInitialPurchaseOrderDetailPageState,
} from
  '../models/view/purchase-order-detail-page-state.factory';
import { PurchaseOrderDetailFacade } from
  './purchase-order-detail.facade';

describe('PurchaseOrderDetailFacade', () => {
  it('加工指示作成ではWorkflowを実行せず入力画面へ遷移する', () => {
    const navigate = vi.fn().mockResolvedValue(true);
    const executeAction = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        PurchaseOrderDetailFacade,
        {
          provide: PurchaseOrderApiService,
          useValue: {},
        },
        {
          provide: MetadataService,
          useValue: {},
        },
        {
          provide: WorkflowService,
          useValue: { executeAction },
        },
        {
          provide: PurchaseOrderDetailAdapter,
          useValue: {},
        },
        {
          provide: LayoutTreeBuilderService,
          useValue: {},
        },
        {
          provide: Router,
          useValue: { navigate },
        },
      ],
    });

    const facade = TestBed.inject(PurchaseOrderDetailFacade);
    facade.state.set({
      ...createInitialPurchaseOrderDetailPageState(),
      dataContext: {
        purchaseOrder: {
          purchaseOrderId: 1,
          purchaseOrderNo: 'PO-0001',
          projectId: 1,
          projectName: 'Project',
          supplierId: 1,
          supplierName: 'Supplier',
          orderDate: '2026-09-29',
          currencyCode: 'JPY',
          statusCode: 'ORDER_APPROVED',
          paymentTermCode: null,
          deliveryTermCode: null,
          remarks: null,
          lines: [],
        },
        runtime: { mode: 'VIEW' },
      },
      workflow: {
        instanceId: 10,
        currentNode: 'ORDER_APPROVED',
        status: 'RUNNING',
        availableActions: [],
      },
    });

    facade.executeWorkflowAction({
      code: 'CREATE_PROCESSING_INSTRUCTION',
      label: '加工指示作成',
    });

    expect(navigate).toHaveBeenCalledWith([
      '/processing-instructions/new',
      1,
    ]);
    expect(executeAction).not.toHaveBeenCalled();
  });
});
