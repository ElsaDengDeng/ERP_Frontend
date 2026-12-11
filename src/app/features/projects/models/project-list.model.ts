export interface ProjectListItem {
  readonly projectId: number;
  readonly projectNo: string;
  readonly projectName: string;
  readonly customerId: number;
  readonly statusCode: string | null;
  readonly startDate: string | null;
  readonly targetCompletionDate: string | null;
}

export interface ProjectListPageResponse {
  readonly content: readonly ProjectListItem[];
  readonly number: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}
