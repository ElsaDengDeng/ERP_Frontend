import { HttpErrorResponse } from '@angular/common/http';
import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, defer, forkJoin, map, Observable, of, Subject, switchMap, takeUntil, tap } from 'rxjs';

import { ProcessingInstructionApiService } from '../../../core/api/processing-instruction-api.service';
import { WorkflowService } from '../../../workflow/services/workflow.service';
import { WorkflowState } from '../../../workflow/models/workflow-state.model';
import { ProcessingInstructionDraftResponse, ProcessingInstructionDraftLineResponse } from '../models/api/processing-instruction-draft-response.model';

const actionCode = 'CREATE_PROCESSING_INSTRUCTION';
const decimal = /^\d{1,14}(?:\.\d{1,4})?$/;
const optional = (text: string) => text.trim() || null;

function createLine(line: ProcessingInstructionDraftLineResponse) {
  return new FormGroup({
    lineNo: new FormControl(line.lineNo, { nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)] }),
    purchaseOrderDetailId: new FormControl(line.purchaseOrderDetailId, { nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)] }),
    productCode: new FormControl(line.productCode, { nonNullable: true }),
    productName: new FormControl(line.productName, { nonNullable: true }),
    processCode: new FormControl(line.processCode ?? '', { nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(30)] }),
    instructionQuantity: new FormControl<number | null>(line.instructionQuantity,
      [Validators.required, Validators.min(0.0001), Validators.pattern(decimal)]),
    unitCode: new FormControl(line.unitCode, { nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(10)] }),
    specification: new FormControl(line.specification ?? '', { nonNullable: true }),
  });
}

@Injectable()
export class ProcessingInstructionCreateFacade {
  private readonly api = inject(ProcessingInstructionApiService);
  private readonly workflows = inject(WorkflowService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sourceChanged = new Subject<void>();

  readonly source = signal<ProcessingInstructionDraftResponse['sourcePurchaseOrder'] | null>(null);
  readonly factoryOptions = signal<ProcessingInstructionDraftResponse['factoryOptions']>([]);
  readonly workflow = signal<WorkflowState | null>(null);
  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly requiresReload = signal(false);
  readonly saved = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = new FormGroup({
    instructionNo: new FormControl('', { nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(30)] }),
    factoryId: new FormControl<number | null>(null,
      [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]),
    instructionDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    plannedStartDate: new FormControl('', { nonNullable: true }),
    plannedEndDate: new FormControl('', { nonNullable: true }),
    remarks: new FormControl('', { nonNullable: true }),
    details: new FormArray<ReturnType<typeof createLine>>([], [Validators.required]),
  }, {
    validators: control => {
      const start = control.get('plannedStartDate')?.value as string;
      const end = control.get('plannedEndDate')?.value as string;
      return start && end && end < start ? { endBeforeStart: true } : null;
    },
  });

  readonly canSave = computed(() =>
    this.source() !== null && !this.loading() && !this.submitting()
    && !this.requiresReload() && !this.saved() && this.factoryOptions().length > 0
    && this.workflow()?.status === 'RUNNING'
    && this.workflow()?.currentNode === 'ORDER_APPROVED'
    && this.workflow()?.availableActions.some(action => action.code === actionCode) === true,
  );

  load(purchaseOrderId: number): Observable<void> {
    return defer(() => {
      this.sourceChanged.next();
      this.loading.set(true);
      this.submitting.set(false);
      this.error.set(null);
      this.saved.set(false);
      this.requiresReload.set(false);
      this.source.set(null);
      this.workflow.set(null);
      this.factoryOptions.set([]);
      this.form.reset({ instructionNo: '', factoryId: null, instructionDate: '',
        plannedStartDate: '', plannedEndDate: '', remarks: '' });
      this.form.controls.details.clear();

      return forkJoin({
        draft: this.api.prepareDraft(purchaseOrderId),
        workflow: this.workflows.getRuntime('PURCHASE_ORDER', purchaseOrderId),
      }).pipe(
        tap(({ draft, workflow }) => {
          if (draft.sourcePurchaseOrder.purchaseOrderId !== purchaseOrderId
            || draft.draft.purchaseOrderId !== purchaseOrderId) {
            throw new Error('下書きの製品発注書IDが一致しません。');
          }
          this.form.patchValue({
            instructionNo: draft.draft.instructionNo ?? '', factoryId: draft.draft.factoryId,
            instructionDate: draft.draft.instructionDate,
            plannedStartDate: draft.draft.plannedStartDate ?? '',
            plannedEndDate: draft.draft.plannedEndDate ?? '', remarks: draft.draft.remarks ?? '',
          });
          draft.draft.details.forEach(line => this.form.controls.details.push(createLine(line)));
          this.source.set(draft.sourcePurchaseOrder);
          this.factoryOptions.set(draft.factoryOptions);
          this.workflow.set(workflow);
          this.loading.set(false);

          if (!this.canSave()) {
            this.error.set('現在の工程・実行可能操作・工場の選択肢を確認してください。');
          } else if (!draft.draft.details.length) {
            this.error.set('発注明細がありません。製品発注書を確認してください。');
          }
        }),
        map(() => undefined),
        catchError((error: unknown) => {
          this.source.set(null);
          this.workflow.set(null);
          this.loading.set(false);
          this.error.set(this.message(error, '加工指示の下書き・業務フローを取得できませんでした。'));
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
    this.loading.set(false);
    this.submitting.set(false);
    this.saved.set(false);
    this.error.set('製品発注書IDが不正です。');
  }

  save(): void {
    if (!this.canSave()) return;
    this.error.set(null);
    this.form.markAllAsTouched();
    const value = this.form.getRawValue();
    if (this.form.invalid) {
      this.error.set('必須項目・数量・加工予定日を確認してください。');
      return;
    }
    if (!this.factoryOptions().some(option => option.value === value.factoryId)) {
      this.error.set('選択肢にある工場を選んでください。');
      return;
    }

    const source = this.source()!;
    const expectedWorkflow = this.workflow()!;
    // 表示用の商品情報を除外。発注IDは読み込み済みの発注元から取得する。
    const payload = {
      processingInstructionRequest: {
        instructionNo: value.instructionNo.trim(),
        purchaseOrderId: source.purchaseOrderId,
        factoryId: value.factoryId!,
        instructionDate: value.instructionDate,
        plannedStartDate: optional(value.plannedStartDate),
        plannedEndDate: optional(value.plannedEndDate),
        remarks: optional(value.remarks),
        details: value.details.map(line => ({
          lineNo: line.lineNo, purchaseOrderDetailId: line.purchaseOrderDetailId,
          processCode: line.processCode.trim(), instructionQuantity: line.instructionQuantity!,
          unitCode: line.unitCode.trim(), specification: optional(line.specification),
        })),
      },
    };

    this.submitting.set(true);
    let executionStarted = false;
    this.workflows.getRuntime('PURCHASE_ORDER', source.purchaseOrderId).pipe(
      switchMap(workflow => {
        this.workflow.set(workflow);
        if (workflow.instanceId !== expectedWorkflow.instanceId
          || workflow.status !== 'RUNNING' || workflow.currentNode !== 'ORDER_APPROVED'
          || !workflow.availableActions.some(action => action.code === actionCode)) {
          this.requiresReload.set(true);
          throw new Error('発注工程が変更されています。発注書詳細で確認してください。');
        }
        executionStarted = true;
        return this.workflows.executeAction(workflow.instanceId, actionCode, payload);
      }),
      takeUntil(this.sourceChanged),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: workflow => {
        this.workflow.set(workflow);
        this.saved.set(true);
        this.submitting.set(false);
        void this.router.navigate(['/orders-detail', source.purchaseOrderId]).then(navigated => {
          if (!navigated) this.error.set('登録済みです。発注書詳細へのリンクから確認してください。');
        }).catch(() => {
          this.error.set('登録済みです。発注書詳細へのリンクから確認してください。');
        });
      },
      error: (error: unknown) => {
        this.submitting.set(false);
        const uncertain = executionStarted && (!(error instanceof HttpErrorResponse)
          || error.status === 0 || error.status >= 500);
        if (uncertain || (error instanceof HttpErrorResponse && error.status === 409)) {
          this.requiresReload.set(true);
        }
        this.error.set(uncertain
          ? '登録結果を確認できません。発注書詳細で登録状況を確認してから操作してください。'
          : this.message(error, '加工指示を登録できませんでした。'));
      },
    });
  }

  private message(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
      return error.error.message;
    }
    return error instanceof Error ? error.message : fallback;
  }
}
