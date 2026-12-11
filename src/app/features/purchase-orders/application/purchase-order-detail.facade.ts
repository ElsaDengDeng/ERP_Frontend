import { inject, Injectable, signal } from "@angular/core";
import { Router } from "@angular/router";
import { PurchaseOrderApiService } from "../../../core/api/purchase-order-api.service";
import { MetadataService } from "../../../metadata/services/metadata.service";
import { PurchaseOrderDetailAdapter } from "../adapters/purchase-order-detail.adapter";
import { LayoutTreeBuilderService } from "../../../metadata/services/layout-tree-builder.service";
import { PurchaseOrderDetailPageState } from "../models/view/purchase-order-detail-page-state.model";
import { forkJoin, map, switchMap } from "rxjs";
import { createInitialPurchaseOrderDetailPageState } from "../models/view/purchase-order-detail-page-state.factory";
import { WorkflowAction } from "../../../workflow/models/workflow-action.model";
import { WorkflowService } from '../../../workflow/services/workflow.service';
@Injectable()
export class PurchaseOrderDetailFacade {
    private static readonly CREATE_PROCESSING_INSTRUCTION =
        'CREATE_PROCESSING_INSTRUCTION';

    private readonly purchaseOrderApi = inject(PurchaseOrderApiService);
    private readonly metadataService = inject(MetadataService);
    private readonly workflowService = inject(WorkflowService);
    private readonly adapter = inject(PurchaseOrderDetailAdapter);
    private readonly treeBuilder = inject(LayoutTreeBuilderService);
    private readonly router = inject(Router);

    readonly state = signal<PurchaseOrderDetailPageState>(
        createInitialPurchaseOrderDetailPageState(),
    );

    load(purchaseOrderId: number): void {
        this.state.update((state) => ({
            ...state,
            loading: {
                ...state.loading,
                page: true
            },
            error: undefined,
        }))

        forkJoin({
            response: this.purchaseOrderApi.getById(purchaseOrderId),
            metadata: this.metadataService.getLayout('PURCHASE_ORDER_DETAIL'),
            workflow: this.workflowService.getRuntime('PURCHASE_ORDER', purchaseOrderId),   
        }).subscribe({
            next: ({ response, metadata, workflow }) => {
                const purchaseOrder = this.adapter.fromResponse(response);

                this.state.set({
                    dataContext: {
                        purchaseOrder,
                        runtime: {
                            mode: 'VIEW',
                        },
                    },
                    layoutTree: this.treeBuilder.build(metadata.nodes),
                    fieldDefinitions: new Map(
                        metadata.fields.map((field) => [field.fieldKey, field]),
                    ),
                   workflow,
                    validation: {
                        valid: true,
                        errors: [],
                    },
                    loading: {
                        page: false,
                        businessData: false,
                        metadata: false,
                        workflow: false,
                    },
                    initialized: true,
                    mode: 'VIEW',
                    error: undefined,
                });
            },
            error: () => {
                this.state.update((state) => ({
                    ...state,
                    loading: {
                        ...state.loading,
                        page: false
                    },
                    error: '受注詳細を取得できませんでした。',
                }))
            },
        })
    }

    executeWorkflowAction(action: WorkflowAction): void {
        const current = this.state();
        const workflow = current.workflow;
        const purchaseOrderId = current.dataContext?.purchaseOrder.purchaseOrderId;

        if (!workflow || !purchaseOrderId || current.loading.workflow) {
            return;
        }

        if (
            action.code ===
            PurchaseOrderDetailFacade.CREATE_PROCESSING_INSTRUCTION
        ) {
            void this.router.navigate([
                '/processing-instructions/new',
                purchaseOrderId,
            ]);
            return;
        }
        // 1. ローディング状態を開始
        this.state.update((state) => ({
            ...state,
            loading: {
                ...state.loading,
                workflow: true
            },
            error: undefined,
        }));
        // 2. ワークフローサービスを呼び出してアクションを実行
        this.workflowService.executeAction(workflow.instanceId, action.code)
            .pipe(
                // 3. ワークフロー更新後、関連データを再取得
                switchMap((nextWorkflow) => 
                    this.purchaseOrderApi.getById(purchaseOrderId).pipe(
                        map((response) => ({
                            nextWorkflow,
                            response
                        })),
                    ),
                ),
            )
            .subscribe({
                // 4. 成功時の処理
                next: ({ nextWorkflow, response }) => {
                    const purchaseOrder = this.adapter.fromResponse(response);
                    // 5. Stateを更新してUIに変更を通知
                    this.state.update((state) => ({
                        ...state,
                        dataContext: {
                            purchaseOrder, // 更新された購買発注データ
                            runtime: {
                                mode: state.mode === 'EDIT' ? 'EDIT' : 'VIEW',
                            },
                        },
                        workflow: nextWorkflow, // 更新されたワークフローの状態
                        // ローディング終了
                        loading: {
                            ...state.loading,
                            workflow: false
                        },
                        error: undefined,
                    }))
                },
                error: () => {
                    this.state.update((state) => ({
                        ...state,
                        loading: {
                            ...state.loading,
                            workflow: false
                        },
                        error: 'Workflow Actionを実行できませんでした。',
                    }))
                },
            })
        
    }
}
