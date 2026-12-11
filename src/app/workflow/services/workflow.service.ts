import { inject, Injectable } from "@angular/core";
import { WorkflowApiService, WorkflowRuntimeResponse } from "../components/workflow-api.service";
import { map, Observable } from "rxjs";
import { WorkflowState } from "../models/workflow-state.model";

@Injectable({ providedIn: 'root' })
export class WorkflowService {
  private readonly api = inject(WorkflowApiService);

  getRuntime(
    businessType: string,
    businessId: number,
  ): Observable<WorkflowState> {
    return this.api.getRuntime(businessType, businessId).pipe(map(this.toState));
  }

  executeAction(
    instanceId: number,
    actionCode: string,
    payload: Readonly<Record<string, unknown>> = {},
  ): Observable<WorkflowState> {
    return this.api.executeAction(instanceId, actionCode, payload).pipe(map(this.toState));
  }

  private readonly toState = (response: WorkflowRuntimeResponse): WorkflowState => ({
    instanceId: response.workflowInstanceId,
    currentNode: response.currentNode.code,
    status: response.instanceStatus,
    allowedOperations: response.allowedOperations,
    availableActions: response.availableTransitions.map((transition) => ({
        code: transition.code,
        label: transition.name,
    })),
  });
}
