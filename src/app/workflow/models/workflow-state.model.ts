import { WorkflowAction } from './workflow-action.model';

export interface WorkflowState {
  allowedOperations?: readonly string[];
  instanceId: number;

  currentNode: string;

  status: 'RUNNING' | 'COMPLETED' | 'CANCELLED' | string;

  availableActions: WorkflowAction[];
}
