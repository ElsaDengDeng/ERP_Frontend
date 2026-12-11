import { inject, Injectable, signal } from "@angular/core";
import { LayoutNode } from "../../../metadata/layout-tree/layout-node.model";
import { FieldDefinition } from "../../../metadata/models/field-definition.model";
import { ProcessingInstructionListItem } from "../models/buisness/processing-instruction-list-item";
import { Router } from "@angular/router";
import { ProcessingInstructionApiService } from "../../../core/api/processing-instruction-api.service";
import { MetadataService } from "../../../metadata/services/metadata.service";
import { LayoutTreeBuilderService } from "../../../metadata/services/layout-tree-builder.service";
import { forkJoin } from "rxjs";

interface ProcessingInstructionListState {
    readonly loading: boolean;
    readonly error?: string;
    readonly instructions: readonly ProcessingInstructionListItem[];
    readonly fields: readonly FieldDefinition[];
    readonly layoutTree?: LayoutNode;
    readonly page: number;
    readonly size: number;
    readonly totalElements: number;
    readonly totalPages: number;
    readonly first: boolean;
    readonly last: boolean;
}

const INITIAL_STATE: ProcessingInstructionListState = {
    loading: false,
    instructions: [],
    fields: [],
    layoutTree: undefined,
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
    first: true,
    last: true,
}

@Injectable()
export class ProcessingInstructionListFacade {
    private readonly router = inject(Router);
    private readonly api = inject(ProcessingInstructionApiService);
    private readonly metadataService = inject(MetadataService);
    private readonly treeBuilder = inject(LayoutTreeBuilderService);

    readonly state = signal<ProcessingInstructionListState>(INITIAL_STATE);

    load(page = 0): void {
        const current = this.state();
        this.state.set({ ...current, loading: true, error: undefined });

        forkJoin({
            instructions: this.api.getList(page, current.size),
            metadata: this.metadataService.getLayout('PROCESSING_INSTRUCTION_LIST'),
        }).subscribe({
            next: ({ instructions, metadata }) => {
                this.state.set({
                    loading: false,
                    instructions: instructions.content,
                    fields: metadata.fields,
                    layoutTree: this.treeBuilder.build(metadata.nodes),
                    page: instructions.number,
                    size: instructions.size,
                    totalElements: instructions.totalElements,
                    totalPages: instructions.totalPages,
                    first: instructions.first,
                    last: instructions.last,
                });
            },
            error: (error) => {
                this.state.set({ ...this.state(), loading: false, error: '加工指示書を取得できません。時間をおいて再度お試しください。' });
            },
        });
    }

    previousPage(): void {
        if (!this.state().first) {
            this.load(this.state().page - 1);
        }
    }

    nextPage(): void {
        if (!this.state().last) {
            this.load(this.state().page + 1);
        }
    }

    openInstructionAt(rowIndex: number): void {
        const instruction = this.state().instructions[rowIndex];

        if (!instruction) {
            this.state.update((state) => ({ ...state, error: '加工指示書が存在しません。' }));
            return;
        }


        void this.router.navigate(['/processing-instructions', instruction.processingInstructionId]);
    }
}
