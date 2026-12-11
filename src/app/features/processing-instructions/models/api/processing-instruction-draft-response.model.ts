import { SelectOption } from "../view/processing-instruction-create-data-context";

export interface ProcessingInstructionDraftResponse {
  readonly sourcePurchaseOrder: {
    readonly purchaseOrderId: number;
    readonly purchaseOrderNo: string;
    readonly supplierName: string;
  };

  readonly draft: {
    readonly instructionNo: string | null;
    readonly purchaseOrderId: number;
    readonly factoryId: number | null;
    readonly instructionDate: string;
    readonly plannedStartDate: string | null;
    readonly plannedEndDate: string | null;
    readonly remarks: string | null;
    readonly details:
      readonly ProcessingInstructionDraftLineResponse[];
  };

  readonly factoryOptions: readonly SelectOption[];
}

export interface ProcessingInstructionDraftLineResponse {
  readonly lineNo: number;
  readonly purchaseOrderDetailId: number;
  readonly productCode: string;
  readonly productName: string;
  readonly processCode: string | null;
  readonly instructionQuantity: number;
  readonly unitCode: string;
  readonly specification: string | null;
}