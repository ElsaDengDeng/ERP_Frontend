import { ProcessingInstructionCreatePageState } from
  './processing-instruction-create-page-state.model';

export function createInitialProcessingInstructionState():
  ProcessingInstructionCreatePageState {
  return {
    loading: true,
    submitting: false,
    error: undefined,
    dataContext: undefined,
    layoutTree: undefined,
    fieldDefinitions: new Map(),
    workflow: undefined,
    formGroup: undefined,
    selectOptions: new Map(),
    validation: {
      valid: true,
      errors: [],
    },
  };
}