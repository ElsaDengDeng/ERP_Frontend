export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export interface ValidationError {
  fieldKey: string;
  message: string;

  dataPath?: string;
  code?: string;
}