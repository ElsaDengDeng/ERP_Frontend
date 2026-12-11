export type Money = string;
export type AccountingStatus = 'DRAFT' | 'POSTED';
export type ApprovalStatus = 'NOT_SUBMITTED' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
export interface JournalLineInput {
    lineNo: number; accountId: number; subAccountId: number | null; lineDescription: string | null;
    debitAmount: Money; creditAmount: Money; taxCodeId: number | null;
    customerId: number | null; supplierId: number | null; bankAccountId: number | null; dueDate: string | null;
}
export interface JournalDraft {
    journalNo: string; fiscalPeriodId: number; documentDate: string; postingDate: string;
    description: string; lines: JournalLineInput[];
}
export interface JournalLine extends JournalLineInput { id: number; taxRateSnapshot: string | null; }
export interface JournalView {
    id: number; journalNo: string; fiscalPeriodId: number; documentDate: string; postingDate: string;
    description: string; currencyCode: 'JPY'; sourceType: 'MANUAL' | 'AUTO';
    status: AccountingStatus; approvalStatus: ApprovalStatus; financialRevision: number;
    approvedRevision: number | null; version: string; submittedBy: string | null; approvedBy: string | null;
    postedAt: string | null; postedBy: string | null; originalJournalId: number | null; reversalReason: string | null;
    debitTotal: Money; creditTotal: Money; balanceDifference: Money; lines: JournalLine[];
}
export interface JournalSummary {
    id: number; journalNo: string; documentDate: string; postingDate: string; description: string;
    status: AccountingStatus; approvalStatus: ApprovalStatus; financialRevision: number;
    sourceType: 'MANUAL' | 'AUTO'; debitTotal: Money; creditTotal: Money;
}
export interface JournalPage<T> { content: T[]; number: number; size: number; totalElements: number; totalPages: number; }
export interface JournalAction { expectedVersion: string; reason: string | null; traceId: string; }
export interface JournalReverse extends JournalAction { fiscalPeriodId: number; postingDate: string; }
export interface JournalEvent {
    id: number; journalId: number; eventVersion: number;
    status: 'PENDING' | 'PROCESSING' | 'SUCCEEDED' | 'FAILED';
    attempts: number; error: string | null; requestKey: string;
}
export interface JournalSimulation { journal: JournalView; issues: { code: string; message: string }[]; }
export interface JournalOption {
    id: number; code: string; name: string; selectable: boolean; accountId: number | null; rate: string | null;
}
export interface JournalOptions {
    fiscalPeriods: JournalOption[]; accounts: JournalOption[]; subAccounts: JournalOption[];
    taxCodes: JournalOption[]; customers: JournalOption[]; suppliers: JournalOption[]; bankAccounts: JournalOption[];
}
