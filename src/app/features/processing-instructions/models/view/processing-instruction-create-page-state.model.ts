import { FormGroup } from '@angular/forms';

import { LayoutNode } from
  '../../../../metadata/layout-tree/layout-node.model';
import { FieldDefinition } from
  '../../../../metadata/models/field-definition.model';
import { ValidationResult } from
  '../../../../shared/models/validation-result.model';
import { SelectOption } from
  '../../../../shared/models/select-option.model';
import { WorkflowState } from
  '../../../../workflow/models/workflow-state.model';
import { ProcessingInstructionCreateDataContext } from
  './processing-instruction-create-data-context';

export interface ProcessingInstructionCreatePageState {
  readonly loading: boolean;
  readonly submitting: boolean;
  readonly error?: string;

  readonly dataContext?:
    ProcessingInstructionCreateDataContext;

  readonly layoutTree?: LayoutNode;

  readonly fieldDefinitions:
    ReadonlyMap<string, FieldDefinition>;

  readonly workflow?: WorkflowState;

  readonly formGroup?: FormGroup;

  readonly selectOptions:
    ReadonlyMap<
      string,
      readonly SelectOption[]
    >;

  readonly validation: ValidationResult;
}