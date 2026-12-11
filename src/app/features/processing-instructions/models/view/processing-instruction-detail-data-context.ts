import { ProcessingInstructionDetail } from '../buisness/processing-instruction-detail';

export interface ProcessingInstructionDetailDataContext {
  readonly processingInstruction: ProcessingInstructionDetail;
  readonly runtime: { readonly mode: 'VIEW' | 'EDIT' };
}
