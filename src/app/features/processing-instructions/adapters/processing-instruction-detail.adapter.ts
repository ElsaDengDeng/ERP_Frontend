import { Injectable } from '@angular/core';
import { ProcessingInstructionDetailResponse } from '../models/buisness/processing-instruction-detail-response';
import { ProcessingInstructionDetail } from '../models/buisness/processing-instruction-detail';

@Injectable({ providedIn: 'root' })
export class ProcessingInstructionDetailAdapter {
  fromResponse(response: ProcessingInstructionDetailResponse): ProcessingInstructionDetail {
    return {
      processingInstructionId: response.processingInstructionId,
      instructionNo: response.instructionNo,
      purchaseOrderId: response.purchaseOrderId,
      factoryId: response.factoryId,
      instructionDate: response.instructionDate,
      plannedStartDate: response.plannedStartDate,
      plannedEndDate: response.plannedEndDate,
      statusCode: response.status,
      remarks: response.remarks,
      lines: response.details.map(line => ({ ...line })),
    };
  }
}
