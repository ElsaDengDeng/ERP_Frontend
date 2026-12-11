import { Injectable } from "@angular/core";
import { ProcessingInstructionCreateDataContext } from "./processing-instruction-create-data-context";
import { FieldDefinition } from "../../../../metadata/models/field-definition.model";
import { FormArray, FormControl, FormGroup, ValidatorFn, Validators } from "@angular/forms";
import { ProcessingInstructionDetailPageState } from "./processing-instruction-detail-page-state";

@Injectable({ providedIn: 'root' })
export class ProcessingInstructionFormFactory {
    create(
        context: ProcessingInstructionCreateDataContext,
        field: ReadonlyMap<string, FieldDefinition>,
    ): FormGroup {
        const draft = context.processingInstruction;

        return new FormGroup({
            sourcePurchaseOrder: new FormGroup({
                purchaseOrderId: new FormControl({
                    value: context.sourcePurchaseOrder.purchaseOrderId,
                    disabled: true,
                }),
                purchaseOrderNo: new FormControl({
                    value: context.sourcePurchaseOrder.purchaseOrderNo,
                    disabled: true,
                }),
                supplierName: new FormControl({
                    value: context.sourcePurchaseOrder.supplierName,
                    disabled: true,
                }),

            }),

            processingInstruction: new FormGroup({
                instructionNo: new FormControl(draft.instructionNo, this.validators(field.get('instructionNo'))),
                purchaseOrderId: new FormControl(draft.purchaseOrderId),
                factoryId: new FormControl(draft.factoryId, this.validators(field.get('factoryId'))),
                instructionDate: new FormControl(draft.instructionDate, this.validators(field.get('instructionDate'))),
                plannedStartDate: new FormControl(draft.plannedStartDate),
                plannedEndDate: new FormControl(draft.plannedEndDate),
                remarks: new FormControl(draft.remarks),
                details: new FormArray(draft.details.map((line) => new FormGroup({
                    lineNo: new FormControl(line.lineNo),
                    purchaseOrderDetailId: new FormControl(line.purchaseOrderDetailId),
                    productCode: new FormControl(line.productCode),
                    productName: new FormControl(line.productName),
                    processCode: new FormControl(line.processCode, this.validators(field.get('processCode'))),
                    instructionQuantity: new FormControl(line.instructionQuantity, this.validators(field.get('instructionQuantity'))),
                    unitCode: new FormControl(line.unitCode),
                    specification: new FormControl(line.specification),
                }))),
            }),
        });
    }

    private validators(field: FieldDefinition | undefined): ValidatorFn[] {
        if (!field) {
            return [];
        }

        return field.required
            ? [Validators.required]
            : [];
    }
}
