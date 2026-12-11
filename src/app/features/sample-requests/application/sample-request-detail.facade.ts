import { HttpErrorResponse } from '@angular/common/http';
import {
  computed,
  DestroyRef,
  inject,
  Injectable,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  catchError,
  defer,
  forkJoin,
  Subject,
  takeUntil,
  map,
  Observable,
  of,
  switchMap,
  tap,
} from 'rxjs';

import { SampleRequestApiService } from
  '../../../core/api/sample-request-api.service';
import { WorkflowState } from
  '../../../workflow/models/workflow-state.model';
import { WorkflowService } from
  '../../../workflow/services/workflow.service';
import {
  SampleRequest,
} from '../models/sample-request.model';

import { LayoutNode } from '../../../metadata/layout-tree/layout-node.model';
import { FieldDefinition } from '../../../metadata/models/field-definition.model';
import { LayoutTreeBuilderService } from '../../../metadata/services/layout-tree-builder.service';
import { MetadataService } from '../../../metadata/services/metadata.service';

@Injectable()
export class SampleRequestDetailFacade {
  private readonly api = inject(SampleRequestApiService);
  private readonly workflowService = inject(WorkflowService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly metadataService = inject(MetadataService);
  private readonly treeBuilder = inject(LayoutTreeBuilderService);
  private readonly sourceChanged = new Subject<void>();

  readonly detailLayout = signal<LayoutNode | null>(null);
  readonly detailFields = signal<ReadonlyMap<string, FieldDefinition>>(new Map());
  readonly workflowError = signal<string | null>(null);

  readonly dataContext = computed(() => {
    const source = this.source();
    return source
      ? { source: { ...source, sampleRemarks: source.remarks }, details: source.details }
      : null;
  });

  readonly source = signal<SampleRequest | null>(null);
  readonly workflow = signal<WorkflowState | null>(null);

  readonly loading = signal(false);

  readonly error = signal<string | null>(null);

  readonly canCreateOrder = computed(() => {
    const source = this.source();
    const workflow = this.workflow();

    return source !== null
      && source.statusCode !== 'CANCELLED'
      && source.details.length > 0
      && workflow !== null
      && workflow.status === 'RUNNING'
      && workflow.currentNode === 'REQUEST_CREATED'
      && workflow.availableActions.some(
        action => action.code === 'CREATE_PURCHASE_ORDER',
      )
      && !this.loading();
  });

  load(id: number): Observable<void> {
    return defer(() => {
      this.sourceChanged.next();
      this.loading.set(true);
      this.source.set(null);
      this.workflow.set(null);
      this.detailLayout.set(null);
      this.error.set(null);
      this.workflowError.set(null);

      return forkJoin({
        source: this.api.getById(id),
        detailMetadata: this.metadataService.getLayout('SAMPLE_REQUEST_DETAIL'),
      }).pipe(
        switchMap(data => this.workflowService.getRuntime(
          'SAMPLE_REQUEST', data.source.id,
        ).pipe(
          catchError((error: unknown) => {
            this.workflowError.set(this.errorMessage(
              error, '見積依頼書のWorkflowを取得できません。依頼書の参照のみ可能です。',
            ));
            return of(null);
          }),
          map(workflow => ({ ...data, workflow })),
        )),
        tap(({ source, detailMetadata, workflow }) => {
          if (source.id !== id) throw new Error('依頼書IDが一致しません。');
          const detailLayout = this.treeBuilder.build(detailMetadata.nodes);
          this.detailLayout.set(detailLayout);
          this.detailFields.set(new Map(
            detailMetadata.fields.map(field => [field.fieldKey, field]),
          ));
          this.source.set(source);
          this.workflow.set(workflow);
          this.loading.set(false);
        }),
        map(() => undefined),
        catchError((error: unknown) => {
          this.source.set(null);
          this.loading.set(false);
          this.error.set(this.errorMessage(
            error, '依頼書または画面定義を取得できませんでした。',
          ));
          return of(undefined);
        }),
        takeUntil(this.sourceChanged),
        takeUntilDestroyed(this.destroyRef),
      );
    });
  }

  invalidateRoute(): void {
    this.sourceChanged.next();
    this.source.set(null);
    this.workflow.set(null);
    this.detailLayout.set(null);
    this.loading.set(false);
    this.error.set('依頼書IDが不正です。');
  }

  private errorMessage(
    error: unknown,
    fallback: string,
  ): string {
    if (
      error instanceof HttpErrorResponse
      && typeof error.error?.message === 'string'
    ) {
      return error.error.message;
    }

    return fallback;
  }
}

