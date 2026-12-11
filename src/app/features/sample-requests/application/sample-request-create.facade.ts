import { HttpErrorResponse } from '@angular/common/http';
import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, defer, forkJoin, map, Observable, of, Subject, switchMap, takeUntil, tap } from 'rxjs';

import { ProjectDetailApiService } from '../../../core/api/project-detail-api.service';
import { SampleRequestApiService } from '../../../core/api/sample-request-api.service';
import { ProjectHeader } from '../../projects/models/project-detail.model';
import { WorkflowState } from '../../../workflow/models/workflow-state.model';
import { WorkflowService } from '../../../workflow/services/workflow.service';
import { SampleRequest } from '../models/sample-request.model';
import { SampleRequestCreateOptions, SampleRequestCreateRequest } from '../models/sample-request-create.model';

function today(): string {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')].join('-');
}

const decimal = /^\d{1,14}(?:\.\d{1,4})?$/;

function createLine() {
  return new FormGroup({
    productId: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    requestQuantity: new FormControl<number | null>(null, [
      Validators.required, Validators.min(0.0001), Validators.pattern(decimal),
    ]),
    sampleQuantity: new FormControl<number | null>(0, [
      Validators.required, Validators.min(0), Validators.pattern(decimal),
    ]),
    unitCode: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(10), Validators.pattern(/\S/)],
    }),
    targetUnitPrice: new FormControl<number | null>(null, [
      Validators.min(0), Validators.pattern(decimal),
    ]),
    specification: new FormControl('', {
      nonNullable: true, validators: [Validators.maxLength(500)],
    }),
  });
}

@Injectable()
export class SampleRequestCreateFacade {
  private readonly api = inject(SampleRequestApiService);
  private readonly projectApi = inject(ProjectDetailApiService);
  private readonly workflows = inject(WorkflowService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sourceChanged = new Subject<void>();

  readonly project = signal<ProjectHeader | null>(null);
  readonly workflow = signal<WorkflowState | null>(null);
  readonly options = signal<SampleRequestCreateOptions>({ suppliers: [], products: [] });
  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly requiresReload = signal(false);
  readonly error = signal<string | null>(null);
  readonly saved = signal<SampleRequest | null>(null);

  readonly canSave = computed(() =>
    this.project() !== null && !this.loading() && !this.submitting()
    && !this.requiresReload() && this.saved() === null
    && this.options().suppliers.length > 0 && this.options().products.length > 0
    && this.workflow()?.status === 'RUNNING'
    && this.workflow()?.currentNode === 'SAMPLE_REQUEST',
  );

  readonly form = new FormGroup({
    requestNo: new FormControl('', { nonNullable: true,
      validators: [Validators.required, Validators.maxLength(30), Validators.pattern(/\S/)] }),
    supplierId: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    requestDate: new FormControl(today(), { nonNullable: true, validators: [Validators.required] }),
    dueDate: new FormControl('', { nonNullable: true }),
    typeCode: new FormControl('ESTIMATE', { nonNullable: true, validators: [Validators.maxLength(30)] }),
    remarks: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(500)] }),
    details: new FormArray([createLine()]),
  }, {
    validators: control => {
      const start = control.get('requestDate')?.value as string;
      const end = control.get('dueDate')?.value as string;
      return start && end && end < start ? { dueDateBeforeRequestDate: true } : null;
    },
  });

  load(projectId: number): Observable<void> {
    return defer(() => {
      this.sourceChanged.next();
      this.loading.set(true);
      this.error.set(null);
      this.project.set(null);
      this.workflow.set(null);
      this.saved.set(null);
      this.submitting.set(false);
      this.requiresReload.set(false);
      this.options.set({ suppliers: [], products: [] });
      this.form.reset({ requestNo: '', supplierId: null, requestDate: today(),
        dueDate: '', typeCode: 'ESTIMATE', remarks: '' });
      this.form.controls.details.clear();
      this.form.controls.details.push(createLine());

      return forkJoin({
        detail: this.projectApi.getDetail(projectId),
        options: this.api.getCreateOptions(),
        workflow: this.workflows.getRuntime('PROJECT', projectId),
      }).pipe(
        tap(({ detail, options, workflow }) => {
          this.project.set(detail.project);
          this.options.set(options);
          this.workflow.set(workflow);
          this.loading.set(false);

          if (workflow.status !== 'RUNNING' || workflow.currentNode !== 'SAMPLE_REQUEST') {
            this.error.set('現在の案件工程では見積・サンプル依頼を新規作成できません。');
          } else if (!options.suppliers.length || !options.products.length) {
            this.error.set('仕入先または製品の選択肢がありません。マスタを確認してください。');
          }
        }),
        map(() => undefined),
        catchError((error: unknown) => {
          this.loading.set(false);
          this.error.set(this.message(error, '案件・選択肢・業務フローを取得できませんでした。'));
          return of(undefined);
        }),
      );
    });
  }

  addLine(): void {
    if (this.canSave()) this.form.controls.details.push(createLine());
  }

  invalidateRoute(): void {
    this.sourceChanged.next();
    this.project.set(null);
    this.workflow.set(null);
    this.saved.set(null);
    this.loading.set(false);
    this.submitting.set(false);
    this.error.set('案件IDが不正です。');
  }

  removeLine(index: number): void {
    if (this.canSave() && this.form.controls.details.length > 1) {
      this.form.controls.details.removeAt(index);
    }
  }

  selectProduct(index: number): void {
    const row = this.form.controls.details.at(index);
    const product = this.options().products.find(item => item.id === row.controls.productId.value);
    if (product) row.controls.unitCode.setValue(product.defaultUnitCode);
  }

  save(): void {
    if (!this.canSave()) return;
    this.error.set(null);
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.error.set('必須項目・数量・回答希望日を確認してください。');
      return;
    }

    const value = this.form.getRawValue();
    const project = this.project()!;
    const optional = (text: string) => text.trim() || null;
    const request: SampleRequestCreateRequest = {
      requestNo: value.requestNo.trim(),
      projectId: project.projectId,
      supplierId: value.supplierId!,
      requestDate: value.requestDate,
      dueDate: optional(value.dueDate),
      typeCode: optional(value.typeCode),
      remarks: optional(value.remarks),
      details: value.details.map((row, index) => ({
        lineNo: index + 1,
        productId: row.productId!,
        requestQuantity: row.requestQuantity!,
        sampleQuantity: row.sampleQuantity!,
        unitCode: row.unitCode.trim(),
        targetUnitPrice: row.targetUnitPrice,
        specification: optional(row.specification),
      })),
    };

    this.submitting.set(true);
    // 送信前に工程を再確認。最終的な排他・状態判定はBackend側の責務。
    this.workflows.getRuntime('PROJECT', project.projectId).pipe(
      switchMap(workflow => {
        this.workflow.set(workflow);
        if (workflow.status !== 'RUNNING' || workflow.currentNode !== 'SAMPLE_REQUEST') {
          throw new Error('案件工程が変更されています。案件画面から確認してください。');
        }
        return this.api.create(request);
      }),
      takeUntil(this.sourceChanged),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: response => {
        // 保存成功を確定させてから画面遷移。遷移失敗時も再POSTしない。
        this.saved.set(response);
        this.submitting.set(false);
        void this.router.navigate(['/estimation-request', response.id]).catch(() => {
          this.error.set('依頼書は保存済みです。下のリンクから詳細を開いてください。');
        });
      },
      error: (error: unknown) => {
        this.submitting.set(false);
        const uncertain = error instanceof HttpErrorResponse
          && (error.status === 0 || error.status >= 500);
        const changed = !(error instanceof HttpErrorResponse);
        this.requiresReload.set(uncertain || changed);
        this.error.set(uncertain
          ? '保存結果を確認できません。依頼書一覧で登録状況を確認してから操作してください。'
          : this.message(error, '依頼書を保存できませんでした。'));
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

