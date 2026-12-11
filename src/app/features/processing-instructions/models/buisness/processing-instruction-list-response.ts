export interface ProcessingInstructionListResponse {
    readonly processingInstructionId: number;
    readonly instructionNo: string;
    readonly purchaseOrderId: number;
    readonly factoryId: number;
    readonly instructionDate: string;
    readonly plannedStartDate: string;
    readonly plannedEndDate: string;
    readonly status: string;
}