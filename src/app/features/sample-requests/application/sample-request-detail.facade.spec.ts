import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { SampleRequestApiService } from '../../../core/api/sample-request-api.service';
import { MetadataService } from '../../../metadata/services/metadata.service';
import { LayoutTreeBuilderService } from '../../../metadata/services/layout-tree-builder.service';
import { WorkflowService } from '../../../workflow/services/workflow.service';
import { SampleRequestDetailFacade } from './sample-request-detail.facade';

describe('SampleRequestDetailFacade document workflow', () => {
  const source = { id: 25, projectId: 6, statusCode: 'DRAFT', details: [{ id: 44 }] };
  const runtime = { instanceId: 14, status: 'RUNNING', currentNode: 'REQUEST_CREATED',
    availableActions: [{ code: 'CREATE_PURCHASE_ORDER', label: '作成' }] };
  let facade: SampleRequestDetailFacade;
  let getRuntime: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getRuntime = vi.fn(() => of(runtime));
    TestBed.configureTestingModule({ providers: [
      SampleRequestDetailFacade,
      { provide: SampleRequestApiService, useValue: { getById: () => of(source) } },
      { provide: WorkflowService, useValue: { getRuntime } },
      { provide: MetadataService, useValue: { getLayout: () => of({ nodes: [], fields: [] }) } },
      { provide: LayoutTreeBuilderService, useValue: { build: () => null } },
    ] });
    facade = TestBed.inject(SampleRequestDetailFacade);
  });

  it('uses the request ID and enables purchase order creation', () => {
    facade.load(25).subscribe();
    expect(getRuntime).toHaveBeenCalledWith('SAMPLE_REQUEST', 25);
    expect(facade.canCreateOrder()).toBe(true);
  });

  it('does not treat the project entry node as a document workflow', () => {
    getRuntime.mockReturnValue(of({ ...runtime, currentNode: 'SAMPLE_REQUEST' }));
    facade.load(25).subscribe();
    expect(facade.canCreateOrder()).toBe(false);
  });

  it('keeps the source readable when the document workflow is missing', () => {
    getRuntime.mockReturnValue(throwError(() => new Error('missing workflow')));
    facade.load(25).subscribe();
    expect(facade.source()?.id).toBe(25);
    expect(facade.workflowError()).toBeTruthy();
    expect(facade.canCreateOrder()).toBe(false);
  });
});
