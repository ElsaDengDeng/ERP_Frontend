import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, forkJoin, map, of, Subject, switchMap, takeUntil } from 'rxjs';
import { ProcessingInstructionApiService } from '../../../core/api/processing-instruction-api.service';
import { MetadataService } from '../../../metadata/services/metadata.service';
import { LayoutTreeBuilderService } from '../../../metadata/services/layout-tree-builder.service';
import { WorkflowService } from '../../../workflow/services/workflow.service';
import { WorkflowAction } from '../../../workflow/models/workflow-action.model';
import { ProcessingInstructionDetailAdapter } from '../adapters/processing-instruction-detail.adapter';
import { ProcessingInstructionDetailPageState } from '../models/view/processing-instruction-detail-page-state';
import { createInitialProcessingInstructionDetailPageState } from '../models/view/processing-instruction-detail-page-state.factory';

@Injectable()
export class ProcessingInstructionDetailFacade {
  private readonly api = inject(ProcessingInstructionApiService);
  private readonly metadata = inject(MetadataService);
  private readonly workflows = inject(WorkflowService);
  private readonly adapter = inject(ProcessingInstructionDetailAdapter);
  private readonly treeBuilder = inject(LayoutTreeBuilderService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sourceChanged = new Subject<void>();

  readonly state = signal<ProcessingInstructionDetailPageState>(createInitialProcessingInstructionDetailPageState());
  readonly workflowError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);

  load(id: number): void {
    this.sourceChanged.next();
    this.workflowError.set(null);
    this.actionError.set(null);
    const initial = createInitialProcessingInstructionDetailPageState();
    if (!Number.isSafeInteger(id) || id <= 0) {
      this.state.set({ ...initial, error: '加工指示書IDが不正です。' });
      return;
    }
    this.state.set({ ...initial, loading: { ...initial.loading, page: true } });
    forkJoin({
      response: this.api.getById(id),
      metadata: this.metadata.getLayout('PROCESSING_INSTRUCTION_DETAIL'),
      workflow: this.workflows.getRuntime('PROCESSING_INSTRUCTION', id).pipe(
        catchError(() => {
          this.workflowError.set('Workflowを取得できません。詳細情報のみ表示します。');
          return of(undefined);
        }),
      ),
    }).pipe(
      map(({ response, metadata, workflow }) => {
        if (response.processingInstructionId !== id) throw new Error('加工指示書IDが一致しません。');
        return {
          ...initial,
          dataContext: { processingInstruction: this.adapter.fromResponse(response), runtime: { mode: 'VIEW' as const } },
          layoutTree: this.treeBuilder.build(metadata.nodes),
          fieldDefinitions: new Map(metadata.fields.map(field => [field.fieldKey, field])),
          workflow,
          initialized: true,
        };
      }),
      takeUntil(this.sourceChanged),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: state => this.state.set(state),
      error: () => this.state.set({ ...initial, error: '加工指示書詳細または画面定義を取得できませんでした。' }),
    });
  }

  executeWorkflowAction(action: WorkflowAction): void {
    const current = this.state();
    const workflow = current.workflow;
    const id = current.dataContext?.processingInstruction.processingInstructionId;
    if (!workflow || !id || current.loading.page || current.loading.workflow
      || workflow.status !== 'RUNNING'
      || !workflow.availableActions.some(available => available.code === action.code)) return;

    this.actionError.set(null);
    if (action.code === 'CREATE_DELIVERY_SCHEDULE') {
      void this.router.navigate(['/delivery-schedules', id]).then(navigated => {
        if (!navigated) this.actionError.set('納品予定画面を開けませんでした。');
      }).catch(() => this.actionError.set('納品予定画面を開けませんでした。'));
      return;
    }
    this.state.update(state => ({ ...state, loading: { ...state.loading, workflow: true } }));
    this.workflows.executeAction(workflow.instanceId, action.code).pipe(
      switchMap(nextWorkflow => {
        // 操作成功後は最新Workflowを保持し、帳票の再取得失敗による再実行を避ける。
        this.state.update(state => ({ ...state, workflow: nextWorkflow }));
        return this.api.getById(id).pipe(map(response => ({ nextWorkflow, response })));
      }),
      takeUntil(this.sourceChanged),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: ({ nextWorkflow, response }) => {
        this.state.update(state => ({
          ...state,
          dataContext: { processingInstruction: this.adapter.fromResponse(response), runtime: { mode: 'VIEW' } },
          workflow: nextWorkflow,
          loading: { ...state.loading, workflow: false },
        }));
      },
      error: () => {
        this.actionError.set('処理結果を確認できません。再読み込みして状態を確認してください。');
        this.state.update(state => ({ ...state, workflow: undefined, loading: { ...state.loading, workflow: false } }));
      },
    });
  }
}
