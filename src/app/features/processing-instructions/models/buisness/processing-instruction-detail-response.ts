export interface ProcessingInstructionDetailResponse {
  readonly processingInstructionId: number;
  readonly instructionNo: string;
  readonly purchaseOrderId: number;
  readonly factoryId: number;
  readonly instructionDate: string;
  readonly plannedStartDate: string | null;
  readonly plannedEndDate: string | null;
  readonly status: string;
  readonly remarks: string | null;
  readonly details: readonly ProcessingInstructionLineResponse[];
}

export interface ProcessingInstructionLineResponse {
  readonly processingInstructionDetailId: number;
  readonly lineNo: number;
  readonly purchaseOrderDetailId: number;
  readonly processCode: string;
  readonly instructionQuantity: number;
  readonly unitCode: string;
  readonly specification: string | null;
}
