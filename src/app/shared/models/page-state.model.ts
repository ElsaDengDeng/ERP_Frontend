export interface PageState<TDataContext> {
  dataContext?: TDataContext;

  loading: boolean;

  initialized: boolean;

  error?: string;
}