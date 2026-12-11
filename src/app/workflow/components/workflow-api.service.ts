import { HttpClient, HttpParams } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";

@Injectable({ providedIn: 'root' })
export class WorkflowApiService {
  private readonly http = inject(HttpClient);

  getRuntime(
    businessType: string,
    businessId: number,
  ): Observable<WorkflowRuntimeResponse> {
    const params = new HttpParams()
      .set('businessType', businessType)
      .set('businessId', businessId);

    return this.http.get<WorkflowRuntimeResponse>(
      '/api/workflows/runtime',
      { params },
    );
  }

  executeAction(
    instanceId: number,
    actionCode: string,
    payload: Readonly<Record<string, unknown>> = {},
  ): Observable<WorkflowRuntimeResponse> {
    return this.http.post<WorkflowRuntimeResponse>(
      `/api/workflows/${instanceId}/actions/${encodeURIComponent(actionCode)}`,
      { payload },
    );
  }
}

export interface WorkflowRuntimeResponse {
  readonly allowedOperations?: readonly string[];
  readonly workflowInstanceId: number;
  readonly workflowCode: string;
  readonly workflowVersion: number;
  readonly businessType: string;
  readonly businessId: number;
  readonly instanceStatus: string;

  readonly currentNode: {
    readonly nodeId: number;
    readonly code: string;
    readonly name: string;
    readonly terminal: boolean;
  };

  readonly availableTransitions: readonly {
    readonly transitionId: number;
    readonly code: string;
    readonly name: string;
  }[];
}
