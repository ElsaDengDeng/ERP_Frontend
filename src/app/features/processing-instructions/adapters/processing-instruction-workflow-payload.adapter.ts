import { Injectable } from "@angular/core";
import { ProcessingInstructionCreateDataContext } from "../models/view/processing-instruction-create-data-context";

@Injectable({ providedIn: 'root' })
export class ProcessingInstructionWorkflowPayloadAdapter {
    toPayload(
        context: ProcessingInstructionCreateDataContext,
    ): Readonly<Record<string, unknown>> {
        const draft = context.processingInstruction;
        return {
            processingInstructionRequest: {
                instructionNo: draft.instructionNo,
                purchaseOrderId: draft.purchaseOrderId,
                factoryId: draft.factoryId,
                instructionDate: draft.instructionDate,
                plannedStartDate: draft.plannedStartDate,
                plannedEndDate: draft.plannedEndDate,
                remarks: draft.remarks,
                details: draft.details.map((line) => ({
                    lineNo: line.lineNo,
                    purchaseOrderDetailId:
                        line.purchaseOrderDetailId,
                    processCode: line.processCode,
                    instructionQuantity:
                        line.instructionQuantity,
                    unitCode: line.unitCode,
                    specification: line.specification,
                })),
            }
        }
    }
}
