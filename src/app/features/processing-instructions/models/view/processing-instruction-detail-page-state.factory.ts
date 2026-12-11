
import { LayoutNode } from "../../../../metadata/layout-tree/layout-node.model";
import { FieldDefinition } from "../../../../metadata/models/field-definition.model";
import { ValidationResult } from "../../../../shared/models/validation-result.model";
import { WorkflowState } from "../../../../workflow/models/workflow-state.model";
import { ProcessingInstructionDetailDataContext } from "./processing-instruction-detail-data-context";
import { ProcessingInstructionDetailPageState } from "./processing-instruction-detail-page-state";

export function createInitialProcessingInstructionDetailPageState(): ProcessingInstructionDetailPageState {
    return {
        dataContext: undefined,
        layoutTree: undefined,
        fieldDefinitions: new Map(),
        workflow: undefined,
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
        initialized: false,
        mode: 'VIEW',
        error: undefined,
    };
}
