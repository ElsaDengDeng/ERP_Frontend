import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ProcessingInstructionApiService } from '../../../../core/api/processing-instruction-api.service';
import { MetadataService } from '../../../../metadata/services/metadata.service';
import { WorkflowService } from '../../../../workflow/services/workflow.service';
import { LayoutTreeBuilderService } from '../../../../metadata/services/layout-tree-builder.service';
import { LayoutRendererComponent } from '../../../../metadata/renderer/layout-renderer/layout-renderer.component';
import { PurchaseOrderDetailAdapter } from '../../../purchase-orders/adapters/purchase-order-detail.adapter';
import { ProcessingInstructionDetailResponse } from '../../models/buisness/processing-instruction-detail-response';
import { ProcessingInstructionDetailPage } from './processing-instruction-detail.page';
import { detailMetadata } from './detail-metadata.fixture';

describe('ProcessingInstructionDetailPage', () => {
  const response: ProcessingInstructionDetailResponse = {
    processingInstructionId: 5, instructionNo: 'PI-0005', purchaseOrderId: 9, factoryId: 3,
    instructionDate: '2026-10-27', plannedStartDate: null, plannedEndDate: null,
    status: 'PROCESSING_INSTRUCTION', remarks: '加工指示の備考',
    details: [{ processingInstructionDetailId: 10, lineNo: 1, purchaseOrderDetailId: 20,
      processCode: 'SEWING', instructionQuantity: 25, unitCode: 'PCS', specification: '仕様テスト' }],
  };
  let api: { getById: ReturnType<typeof vi.fn> };
  let workflows: { getRuntime: ReturnType<typeof vi.fn>; executeAction: ReturnType<typeof vi.fn> };
  let metadata: { getLayout: ReturnType<typeof vi.fn> };
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeEach(() => {
    api = { getById: vi.fn(() => of(response)) };
    workflows = {
      getRuntime: vi.fn(() => of({ instanceId: 50, currentNode: 'INSTRUCTION_CREATED',
        status: 'RUNNING', availableActions: [] })),
      executeAction: vi.fn(),
    };
    metadata = { getLayout: vi.fn(() => of(detailMetadata['PROCESSING_INSTRUCTION_DETAIL'])) };
    params = new BehaviorSubject(convertToParamMap({ processingInstructionId: '5' }));
    TestBed.configureTestingModule({
      imports: [ProcessingInstructionDetailPage],
      providers: [provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: params, snapshot: { paramMap: params.value } } },
        { provide: ProcessingInstructionApiService, useValue: api },
        { provide: WorkflowService, useValue: workflows },
        { provide: MetadataService, useValue: metadata },
      ],
    });
  });

  it('renders headers, enum status, remarks and detail cells from the adapter context', () => {
    const fixture = TestBed.createComponent(ProcessingInstructionDetailPage);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('PI-0005');
    expect(text).toContain('2026/10/27');
    expect(text).toContain('PROCESSING_INSTRUCTION');
    expect(text).toContain('加工指示の備考');
    expect(text).toContain('SEWING');
    expect(text).toContain('仕様テスト');
    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(1);
    expect(workflows.getRuntime).toHaveBeenCalledWith('PROCESSING_INSTRUCTION', 5);
  });

  it('still renders the document if workflow lookup fails', () => {
    workflows.getRuntime.mockReturnValue(throwError(() => new Error('missing instance')));
    const fixture = TestBed.createComponent(ProcessingInstructionDetailPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('詳細情報のみ表示');
    expect(fixture.nativeElement.textContent).toContain('SEWING');
    expect(fixture.nativeElement.querySelector('app-workflow-action-bar')).toBeNull();
  });

  it('shows a recoverable message when Metadata fails', () => {
    metadata.getLayout.mockReturnValue(throwError(() => new Error('missing layout')));
    const fixture = TestBed.createComponent(ProcessingInstructionDetailPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('画面定義を取得できませんでした');
    expect(fixture.nativeElement.querySelector('app-layout-renderer')).toBeNull();
  });

  it('cancels stale document requests when the route ID changes', () => {
    const pending = new Subject<ProcessingInstructionDetailResponse>();
    api.getById.mockReturnValueOnce(pending).mockReturnValue(of({ ...response, processingInstructionId: 6, instructionNo: 'PI-0006' }));
    const fixture = TestBed.createComponent(ProcessingInstructionDetailPage);
    fixture.detectChanges();
    params.next(convertToParamMap({ processingInstructionId: '6' }));
    pending.next(response); pending.complete();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('PI-0006');
    expect(fixture.nativeElement.textContent).not.toContain('PI-0005');
    expect(api.getById).toHaveBeenLastCalledWith(6);
  });

  it('rejects invalid route IDs without requesting business data', () => {
    params.next(convertToParamMap({ processingInstructionId: 'invalid' }));
    const fixture = TestBed.createComponent(ProcessingInstructionDetailPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('IDが不正');
    expect(api.getById).not.toHaveBeenCalled();
  });

  it('shows an empty detail table when the response has no lines', () => {
    api.getById.mockReturnValue(of({ ...response, details: [] }));
    const fixture = TestBed.createComponent(ProcessingInstructionDetailPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('明細データはありません');
    expect(fixture.nativeElement.textContent).toContain('PI-0005');
  });
});

describe('PURCHASE_ORDER_DETAIL Metadata display contract', () => {
  it('resolves the existing purchase order adapter header and row paths', () => {
    TestBed.configureTestingModule({ imports: [LayoutRendererComponent] });
    const metadata = detailMetadata['PURCHASE_ORDER_DETAIL'];
    const purchaseOrder = TestBed.inject(PurchaseOrderDetailAdapter).fromResponse({
      purchaseOrderId: 9, purchaseOrderNo: 'PO-0009', projectId: 1, projectName: 'テスト案件',
      supplierId: 2, supplierName: '仕入先テスト', orderDate: '2026-10-27', currencyCode: 'JPY',
      status: 'ORDER_APPROVED', remarks: '発注備考',
      details: [{ purchaseOrderDetailId: 20, lineNo: 1, productId: 3, productCode: 'P-003',
        productName: '製品テスト', orderedQuantity: 25, unitCode: 'PCS', unitPrice: 120,
        requestedDeliveryDate: null, remarks: '発注明細備考' }],
    });
    const fixture = TestBed.createComponent(LayoutRendererComponent);
    fixture.componentRef.setInput('layoutTree', TestBed.inject(LayoutTreeBuilderService).build(metadata.nodes));
    fixture.componentRef.setInput('fieldDefinitions', new Map(metadata.fields.map(field => [field.fieldKey, field])));
    fixture.componentRef.setInput('dataContext', { purchaseOrder, runtime: { mode: 'VIEW' } });
    fixture.detectChanges();
    for (const text of ['PO-0009', 'テスト案件', '仕入先テスト', 'ORDER_APPROVED', '発注備考', 'P-003', '製品テスト', '発注明細備考']) {
      expect(fixture.nativeElement.textContent).toContain(text);
    }
  });
});
