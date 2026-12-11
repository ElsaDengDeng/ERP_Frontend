import { computed, DestroyRef, inject, Injectable, signal } from "@angular/core";
import { ProjectDetailResponse, ProjectDetailTab, ProjectProgressStatus } from "../models/project-detail.model";
import { ProjectDetailApiService } from "../../../core/api/project-detail-api.service";
import { forkJoin, map } from "rxjs";

import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { LayoutNode } from "../../../metadata/layout-tree/layout-node.model";
import { MetadataService } from "../../../metadata/services/metadata.service";
import { LayoutTreeBuilderService } from "../../../metadata/services/layout-tree-builder.service";
import { FieldDefinition } from "../../../metadata/models/field-definition.model";

interface ProjectDetailState {
    readonly loading: boolean;
    readonly detail?: ProjectDetailResponse;
    readonly layoutTree?: LayoutNode;
    readonly fieldDefinitions: ReadonlyMap<string, FieldDefinition>;
    readonly error?: string;
}

@Injectable()
export class ProjectDetailFacade {
    private readonly api = inject(ProjectDetailApiService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly metadataService = inject(MetadataService);
    private readonly treeBuilder = inject(LayoutTreeBuilderService);

    readonly state = signal<ProjectDetailState>({
        loading: false,
        fieldDefinitions: new Map<string, FieldDefinition>(),
    });

    readonly activeTab = signal<ProjectDetailTab>("OVERVIEW");

    readonly detail = computed(() => this.state().detail);

    readonly project = computed(() => this.state().detail?.project);

    readonly progress = computed(() => this.state().detail?.progress);

    readonly quantitySummary = computed(() => this.state().detail?.quantitySummary);

    readonly schedule = computed(() => this.state().detail?.schedule);

    private selectedProjectId?: number;

    load(projectId: number): void {
        this.selectedProjectId = projectId;
        this.activeTab.set('OVERVIEW');
        this.state.update(state => ({ ...state, loading: true, error: undefined }));
        forkJoin({
            detail: this.api.getDetail(projectId),
            metadata: this.metadataService.getLayout('PROJECT_DETAIL'),
        }).pipe(
            map(({ detail, metadata }) => ({
                detail,
                layoutTree: this.treeBuilder.build(metadata.nodes),
                fieldDefinitions: new Map<string, FieldDefinition>(
                    metadata.fields.map(field => [field.fieldKey, field]),
                ),
            })),
            takeUntilDestroyed(this.destroyRef),
        ).subscribe({
            next: result => {
                if (this.selectedProjectId === projectId) this.state.set({ ...result, loading: false });
            },
            error: () => {
                if (this.selectedProjectId === projectId) this.state.update(state => ({
                    ...state, loading: false,
                    error: '案件詳細または画面レイアウトを取得できませんでした。',
                }));
            },
        });
    }

    retry(): void {
        if (!this.state().loading && this.selectedProjectId !== undefined) this.load(this.selectedProjectId);
    }
    selectTab(tab: ProjectDetailTab): void {
        this.activeTab.set(tab);
    }

    projectStatusLabel(status: string): string {
        switch (status) {
            case "IN_PROGRESS":
                return "進行中";
            case "COMPLETED":
                return "完了";
            case "CANCELLED":
                return "中止";
            case "NOT_STARTED":
                return "未着手";
            default:
                return status;
        }
    }

    progressStatusLabel(status: ProjectProgressStatus): string {
        switch (status) {
            case 'COMPLETED':
                return '完了';
            case 'CURRENT':
                return '現在';
            case 'PENDING':
                return '未着手';
        }
    }

    statusTone(status: string): string {
        switch (status) {
            case 'COMPLETED':
                return 'completed';
            case 'CANCELLED':
                return 'cancelled';
            case 'IN_PROGRESS':
                return 'in-progress';
            default:
                return 'neutral';
        }
    }
}


