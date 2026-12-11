
import { LayoutNode } from "../../../../metadata/layout-tree/layout-node.model";
import { FieldDefinition } from "../../../../metadata/models/field-definition.model";
import { ValidationResult } from "../../../../shared/models/validation-result.model";
import { WorkflowState } from "../../../../workflow/models/workflow-state.model";
import { ProcessingInstructionDetailDataContext } from "./processing-instruction-detail-data-context";

export interface ProcessingInstructionDetailPageState {
    dataContext?: ProcessingInstructionDetailDataContext;
    layoutTree?: LayoutNode;
    fieldDefinitions: Map<string, FieldDefinition>;
    workflow?: WorkflowState;
    validation: ValidationResult;
    loading: {
        page: boolean;
        businessData: boolean;
        metadata: boolean;
        workflow: boolean;
    };
    initialized: boolean;
    mode: 'VIEW' | 'EDIT' | 'CREATE';
    error?: string;
}
