import { ProcessingInstructionLineResponse } from './processing-instruction-detail-response';

export interface ProcessingInstructionDetail {
  readonly processingInstructionId: number;
  readonly instructionNo: string;
  readonly purchaseOrderId: number;
  readonly factoryId: number;
  readonly instructionDate: string;
  readonly plannedStartDate: string | null;
  readonly plannedEndDate: string | null;
  readonly statusCode: string;
  readonly remarks: string | null;
  readonly lines: readonly ProcessingInstructionLine[];
}

export interface ProcessingInstructionLine extends ProcessingInstructionLineResponse {}
