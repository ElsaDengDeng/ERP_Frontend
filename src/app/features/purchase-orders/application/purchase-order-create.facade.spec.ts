import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { SampleRequestApiService } from '../../../core/api/sample-request-api.service';
import { MetadataService } from '../../../metadata/services/metadata.service';
import { LayoutTreeBuilderService } from '../../../metadata/services/layout-tree-builder.service';
import { WorkflowService } from '../../../workflow/services/workflow.service';
import { WorkflowState } from '../../../workflow/models/workflow-state.model';
import { SampleRequest } from '../../sample-requests/models/sample-request.model';
import { PurchaseOrderCreateFacade } from './purchase-order-create.facade';

describe('PurchaseOrderCreateFacade', () => {
  const source: SampleRequest = {
    id: 11, requestNo: 'SR-11', projectId: 22, projectName: '案件',
    supplierId: 33, supplierName: '仕入先', requestDate: '2026-10-20',
    dueDate: null, typeCode: null, statusCode: 'REQUEST_CREATED', remarks: null,
    details: [{ id: 44, lineNo: 1, productId: 55, productCode: 'P-55',
      productName: '製品', requestQuantity: 10, sampleQuantity: 1,
      unitCode: 'PCS', targetUnitPrice: 100, specification: null }],
  };
  const runtime: WorkflowState = {
    instanceId: 66, currentNode: 'REQUEST_CREATED', status: 'RUNNING',
    availableActions: [{ code: 'CREATE_PURCHASE_ORDER', label: '作成' }],
  };
  let facade: PurchaseOrderCreateFacade;
  let api: { getById: ReturnType<typeof vi.fn> };
  let workflows: { getRuntime: ReturnType<typeof vi.fn>; executeAction: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = { getById: vi.fn(() => of(source)) };
    workflows = {
      getRuntime: vi.fn(() => of(runtime)),
      executeAction: vi.fn(() => of({ ...runtime, currentNode: 'PURCHASE_ORDER' })),
    };
    TestBed.configureTestingModule({ providers: [
      PurchaseOrderCreateFacade,
      { provide: SampleRequestApiService, useValue: api },
      { provide: WorkflowService, useValue: workflows },
      { provide: MetadataService, useValue: { getLayout: () => of({ nodes: [], fields: [{ fieldKey: 'purchaseOrderNo' }] }) } },
      { provide: LayoutTreeBuilderService, useValue: { build: () => null } },
    ] });
    facade = TestBed.inject(PurchaseOrderCreateFacade);
    facade.load(11).subscribe();
  });

  function fill(): void {
    facade.form.patchValue({ purchaseOrderNo: ' PO-1 ', orderDate: '2026-10-20' });
    facade.form.controls.details.at(0).controls.unitPrice.setValue(120);
  }

  it('copies quantity and preserves source detail ID but leaves confirmed price empty', () => {
    expect(facade.canCreateOrder()).toBe(true);
    expect(facade.orderFields().has('purchaseOrderNo')).toBe(true);
    expect(workflows.getRuntime).toHaveBeenCalledWith('SAMPLE_REQUEST', 11);
    expect(facade.form.controls.details.at(0).getRawValue()).toMatchObject({
      sampleRequestDetailId: 44, orderedQuantity: 10, unitPrice: null,
    });
    facade.save();
    expect(workflows.executeAction).not.toHaveBeenCalled();
  });

  it('sends the existing workflow contract and prevents another submission after success', () => {
    fill(); facade.save(); facade.save();
    expect(workflows.getRuntime).toHaveBeenLastCalledWith('SAMPLE_REQUEST', 11);
    expect(workflows.executeAction).toHaveBeenCalledTimes(1);
    expect(workflows.executeAction).toHaveBeenCalledWith(66, 'CREATE_PURCHASE_ORDER', {
      purchaseOrderRequest: {
        sampleRequestId: 11, purchaseOrderNo: 'PO-1', orderDate: '2026-10-20',
        currencyCode: 'JPY', paymentTermCode: null, deliveryTermCode: null, remarks: null,
        details: [{ lineNo: 1, sampleRequestDetailId: 44, orderedQuantity: 10,
          unitPrice: 120, requestedDeliveryDate: null, remarks: null }],
      },
    });
    expect(facade.success()).toContain('PO-1');
    expect(facade.canCreateOrder()).toBe(false);
  });

  it('does not create when the project workflow changes before saving', () => {
    fill();
    workflows.getRuntime.mockReturnValue(of({ ...runtime, instanceId: 67 }));
    facade.save();
    expect(workflows.executeAction).not.toHaveBeenCalled();
    expect(facade.requiresReload()).toBe(true);
    expect(facade.error()).toContain('見積依頼書の工程が変更');
  });

  it.each([0, 409, 500])('blocks resubmission after an uncertain result or conflict (%s)', status => {
    fill();
    workflows.executeAction.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
    facade.save(); facade.save();
    expect(workflows.executeAction).toHaveBeenCalledTimes(1);
    expect(facade.requiresReload()).toBe(true);
    expect(facade.submitting()).toBe(false);
  });

  it('blocks double click while a request is pending', () => {
    fill();
    const pending = new Subject<WorkflowState>();
    workflows.executeAction.mockReturnValue(pending);
    facade.save(); facade.save();
    expect(workflows.executeAction).toHaveBeenCalledTimes(1);
    expect(facade.submitting()).toBe(true);
    pending.complete();
  });

  it('disables creation for a cancelled source and rejects a mismatched source ID', () => {
    api.getById.mockReturnValue(of({ ...source, statusCode: 'CANCELLED' }));
    facade.load(11).subscribe();
    expect(facade.canCreateOrder()).toBe(false);
    facade.load(12).subscribe();
    expect(facade.source()).toBeNull();
    expect(facade.loading()).toBe(false);
  });
});
