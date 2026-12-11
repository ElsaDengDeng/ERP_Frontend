import { computed, DestroyRef, inject, Injectable, signal } from "@angular/core";
import { PurchaseOrderFromSampleRequest, SampleRequest } from "../../sample-requests/models/sample-request.model";
import { WorkflowState } from "../../../workflow/models/workflow-state.model";
import { FormArray, FormControl, FormGroup, Validators } from "@angular/forms";
import { catchError, defer, forkJoin, map, Observable, of, Subject, switchMap, takeUntil, tap } from "rxjs";
import { SampleRequestApiService } from "../../../core/api/sample-request-api.service";
import { WorkflowService } from "../../../workflow/services/workflow.service";
import { MetadataService } from "../../../metadata/services/metadata.service";
import { LayoutTreeBuilderService } from "../../../metadata/services/layout-tree-builder.service";
import { LayoutNode } from "../../../metadata/layout-tree/layout-node.model";
import { FieldDefinition } from "../../../metadata/models/field-definition.model";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { HttpErrorResponse } from "@angular/common/http";

@Injectable()
export class PurchaseOrderCreateFacade {
    private readonly api = inject(SampleRequestApiService);
    private readonly workflowService = inject(WorkflowService);
    private readonly destroyRef = inject(DestroyRef);

    private readonly metadataService = inject(MetadataService);
    private readonly treeBuilder = inject(LayoutTreeBuilderService);
    private readonly sourceChanged = new Subject<void>();



    readonly detailLayout = signal<LayoutNode | null>(null);
    readonly orderLayout = signal<LayoutNode | null>(null);
    readonly detailFields = signal<ReadonlyMap<string, FieldDefinition>>(new Map());
    readonly orderFields = signal<ReadonlyMap<string, FieldDefinition>>(new Map());
    readonly workflowError = signal<string | null>(null);

    readonly dataContext = computed(() => {
        const source = this.source();
        return source
            ? { source: { ...source, sampleRemarks: source.remarks }, details: source.details }
            : null;
    })

    readonly source = signal<SampleRequest | null>(null);
    readonly workflow = signal<WorkflowState | null>(null);

    readonly loading = signal(false);
    readonly submitting = signal(false);
    readonly requiresReload = signal(false);

    readonly error = signal<string | null>(null);
    readonly success = signal<string | null>(null);

    private readonly decimalPattern = /^\d{1,14}(?:\.\d{1,4})?$/;

    readonly form = new FormGroup({
        purchaseOrderNo: new FormControl('', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.maxLength(30),
                Validators.pattern(/\S/),
            ],
        }),
        orderDate: new FormControl('', {
            nonNullable: true,
            validators: [Validators.required],
        }),
        currencyCode: new FormControl('JPY', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.pattern(/^[A-Z]{3}$/),
            ],
        }),
        paymentTermCode: new FormControl('', {
            nonNullable: true,
            validators: [Validators.maxLength(30)],
        }),
        deliveryTermCode: new FormControl('', {
            nonNullable: true,
            validators: [Validators.maxLength(30)],
        }),
        remarks: new FormControl('', {
            nonNullable: true,
            validators: [Validators.maxLength(500)],
        }),

        details: new FormArray<FormGroup<{
            lineNo: FormControl<number>;
            sampleRequestDetailId: FormControl<number>;
            orderedQuantity: FormControl<number | null>;
            unitPrice: FormControl<number | null>;
            requestedDeliveryDate: FormControl<string>;
            remarks: FormControl<string>;
        }>>([])
    });

    readonly canCreateOrder = computed(() => {
        const source = this.source();
        const workflow = this.workflow();

        return source !== null
            && source.statusCode !== 'CANCELLED'
            && source.details.length > 0
            && workflow !== null
            && workflow.status === 'RUNNING'
            && workflow.currentNode === 'REQUEST_CREATED'
            && workflow.availableActions.some(action => action.code === 'CREATE_PURCHASE_ORDER')
            && !this.loading()
            && !this.requiresReload()
            && !this.submitting()
            && !this.success();
    });

    load(id: number): Observable<void> {
        return defer(() => {
            this.sourceChanged.next();
            this.submitting.set(false);
            this.loading.set(true);
            this.source.set(null);
            this.workflow.set(null);
            this.detailLayout.set(null);
            this.orderLayout.set(null);
            this.error.set(null);
            this.workflowError.set(null);
            this.success.set(null);
            this.requiresReload.set(false);
            this.form.controls.details.clear();

            return forkJoin({
                source: this.api.getById(id),
                detailMetadata: this.metadataService.getLayout('SAMPLE_REQUEST_DETAIL'),
                orderMetadata: this.metadataService.getLayout('PURCHASE_ORDER_FROM_SAMPLE_CREATE'),
            }).pipe(
                switchMap(data => this.workflowService.getRuntime(
                    'SAMPLE_REQUEST', data.source.id
                ).pipe(
                    catchError((error: unknown) => {
                        this.workflowError.set(this.errorMessage(error, '見積依頼書のWorkflowを取得できません。依頼書の参照のみ可能です。'));
                        return of(null);
                    }),
                    map(workflow => ({ ...data, workflow }))
                )),
                tap(({ source, detailMetadata, orderMetadata, workflow }) => {
                    if (source.id !== id) throw new Error('依頼書IDが一致しません。');
                    const detailLayout = this.treeBuilder.build(detailMetadata.nodes);
                    const orderLayout = this.treeBuilder.build(orderMetadata.nodes);
                    this.initializeForm(source);
                    this.detailLayout.set(detailLayout);
                    this.orderLayout.set(orderLayout);
                    this.detailFields.set(new Map(
                        detailMetadata.fields.map(field => [field.fieldKey, field])
                    ));
                    this.orderFields.set(new Map(
                        orderMetadata.fields.map(field => [field.fieldKey, field])
                    ));
                    this.source.set(source);
                    this.workflow.set(workflow);
                    this.loading.set(false);

                }),
                map(() => undefined),
                catchError((error: unknown) => {
                    this.source.set(null);
                    this.loading.set(false);

                    this.error.set(this.errorMessage(error, '依頼書または画面定義を取得できませんでした。'));
                    return of(undefined);
                }),
                takeUntil(this.sourceChanged),
                takeUntilDestroyed(this.destroyRef)
            );
        });
    }

    invalidateRoute(): void {
        this.sourceChanged.next();
        this.source.set(null);
        this.workflow.set(null);
        this.detailLayout.set(null);
        this.orderLayout.set(null);
        this.loading.set(false);
        this.submitting.set(false);
        this.error.set('依頼書IDが不正です。');
    }

    save(): void {
        const source = this.source();
        const workflow = this.workflow();

        if (!source || !workflow || !this.canCreateOrder() || this.submitting()) return;

        this.error.set(null);
        this.form.markAllAsTouched();

        if (this.form.invalid) {
            this.error.set('入力内容を確認してください。数量・単価は0より大きい値が必要です。');
            return;
        }

        const value = this.form.getRawValue();

        const request: PurchaseOrderFromSampleRequest = {
            sampleRequestId: source.id,
            purchaseOrderNo: value.purchaseOrderNo.trim(),
            orderDate: value.orderDate,
            currencyCode: value.currencyCode,

            paymentTermCode: this.optional(value.paymentTermCode),
            deliveryTermCode: this.optional(value.deliveryTermCode),
            remarks: this.optional(value.remarks),

            details: value.details.map(row => ({
                lineNo: row.lineNo,
                sampleRequestDetailId: row.sampleRequestDetailId,
                orderedQuantity: row.orderedQuantity!,
                unitPrice: row.unitPrice!,
                requestedDeliveryDate: this.optional(row.requestedDeliveryDate),
                remarks: this.optional(row.remarks),
            })),
        };

        this.submitting.set(true);

        let executionStarted = false;

        this.workflowService.getRuntime(
            'SAMPLE_REQUEST', source.id
        ).pipe(
            switchMap(latest => {
                this.workflow.set(latest);
                if (latest.instanceId !== workflow.instanceId
                    || latest.status !== "RUNNING"
                    || latest.currentNode !== "REQUEST_CREATED"
                    || !latest.availableActions.some(action => action.code === "CREATE_PURCHASE_ORDER")
                ) {
                    this.requiresReload.set(true);
                    throw new Error('見積依頼書の工程が変更されています。依頼書詳細で工程を確認してください。');
                }
                executionStarted = true;
                return this.workflowService.executeAction(
                    latest.instanceId, "CREATE_PURCHASE_ORDER", { purchaseOrderRequest: request }
                );
            }),
            takeUntil(this.sourceChanged),
            takeUntilDestroyed(this.destroyRef),
        ).subscribe({
            next: nextWorkflow => {
                // 作成後の再取得に失敗して二重送信することを避け、
                // POSTの成功レスポンスで工程を更新する。 
                this.workflow.set(nextWorkflow);
                this.submitting.set(false);

                this.success.set(
                    `製品発注書「${request.purchaseOrderNo}」を作成しました。発注確定は製品発注書画面で行ってください。`
                )
            },

            error: (error: unknown) => {
                this.submitting.set(false);
                const uncertain = executionStarted && (!(error instanceof HttpErrorResponse) || error.status === 0 || error.status >= 500);

                const conflict = error instanceof HttpErrorResponse && error.status === 409;

                this.requiresReload.set(this.requiresReload() || uncertain || conflict);

                if (uncertain ) {
                    this.error.set(`処理結果を確認できませんでした。再読み込みして工程と製品発注一覧を確認してください。`);
                    return;
                }

                this.error.set(this.errorMessage(error, '製品発注書を作成できませんでした。'));
            }
        });
    }

    private initializeForm(source: SampleRequest) {
        this.form.reset({
            purchaseOrderNo: '',
            orderDate: this.today(),
            currencyCode: 'JPY',
            paymentTermCode: '',
            deliveryTermCode: '',
            remarks: ''
        });

        this.form.controls.details.clear();

        source.details.forEach((detail, index) => {
            this.form.controls.details.push(new FormGroup({
                lineNo: new FormControl(index + 1, {
                    nonNullable: true,
                }),
                sampleRequestDetailId: new FormControl(detail.id, {
                    nonNullable: true,
                }),
                orderedQuantity: new FormControl<number | null>(detail.requestQuantity, [
                    Validators.required,
                    Validators.min(0.0001),
                    Validators.pattern(this.decimalPattern),
                ]),
                // 希望単価を確定単価として扱わず、入力を求める。
                unitPrice: new FormControl<number | null>(null, [
                    Validators.required,
                    Validators.min(0.0001),
                    Validators.pattern(this.decimalPattern),
                ]),
                requestedDeliveryDate: new FormControl('', {
                    nonNullable: true,
                }),
                remarks: new FormControl('', {
                    nonNullable: true,
                    validators: [Validators.maxLength(500)],
                }),
            }));
        });
    }

    private optional(value: string): string | null {
        return value.trim() || null;
    }

    private today(): string {
        const date = new Date();

        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, '0'),
            String(date.getDate()).padStart(2, '0'),
        ].join('-');
    }

    private errorMessage(error: unknown, fallback: string): string {
        if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
            return error.error.message
        }
        return error instanceof Error ? error.message : fallback;
    }

}