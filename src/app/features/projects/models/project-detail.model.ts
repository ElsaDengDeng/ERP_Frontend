export type ProjectProgressStatus = | 'COMPLETED' | 'CURRENT' | 'PENDING';
export type ProjectTabType = | 'ESTIMATE_REQUEST' | 'PURCHASE_ORDER' | 'PROCESSING_INSTRUCTION' | 'PRODUCTION_REPORT' | 'DELIVERY_SCHEDULE';


export type ProjectDetailTab = 'OVERVIEW' | ProjectTabType;

export interface ProjectHeader {
    readonly projectId: number;
    readonly projectNumber: string;
    readonly projectName: string;
    readonly status: string;

    readonly customerId: number;
    readonly customerName: string;

    readonly startDate: string | null;
    readonly plannedCompletionDate: string | null;

    readonly personInChargeId: number | null;
    readonly personInChargeName: string | null;
}

export interface ProjectProgressStep {
    readonly code: string;
    readonly label: string;
    readonly status: ProjectProgressStatus;
    readonly displayOrder: number;
}

export interface ProjectProgress {
  readonly currentStage: string | null;
  readonly steps: readonly ProjectProgressStep[];
}

export interface ProjectQuantitySummary {
  readonly orderedQuantity: number;
  readonly processingInstructionQuantity: number;
  readonly goodQuantity: number;
  readonly defectiveQuantity: number;
  readonly remainingQuantity: number;
}

export interface ProjectScheduleSummary {
  readonly processingStartDate: string | null;
  readonly processingPlannedCompletionDate: string | null;
  readonly plannedDeliveryDate: string | null;
}

export interface ProjectTabSummary {
  readonly tabType: ProjectTabType;
  readonly label: string;
  readonly count: number;
}

export interface ProjectDetailResponse {
  readonly project: ProjectHeader;
  readonly progress: ProjectProgress;
  readonly quantitySummary: ProjectQuantitySummary;
  readonly schedule: ProjectScheduleSummary;
  readonly tabs: readonly ProjectTabSummary[];
}
