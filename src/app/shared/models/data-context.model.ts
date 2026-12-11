export interface DataContext<TBusinessData = unknown> {
  businessData: TBusinessData;

  referenceData: Record<string, unknown>;

  runtimeData: Record<string, unknown>;
}