export interface ProcessingInstructionCreateDataContext {

    readonly sourcePurchaseOrder: {
        readonly purchaseOrderId: number;
        readonly purchaseOrderNo: string;
        readonly supplierName: string;
    }

    readonly processingInstruction: {
        instructionNo: string;
        purchaseOrderId: number;
        factoryId: number | null;
        instructionDate: string;
        plannedStartDate: string | null;
        plannedEndDate: string | null;
        remarks: string | null;
        details: ProcessingInstructionCreateLine[];
    };

    readonly options: {
        readonly factoryIds: readonly SelectOption[];
    }
}

export interface ProcessingInstructionCreateLine {
    lineNo: number;
    purchaseOrderDetailId: number;
    productCode: string;
    productName: string;
    processCode: string;
    instructionQuantity: number;
    unitCode: string;
    specification: string | null;
}

export interface SelectOption  {
    readonly value: number; 
    readonly label: string;
}