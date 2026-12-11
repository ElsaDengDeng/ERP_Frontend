export interface FieldDefinition {
  readonly fieldKey: string;
  readonly label: string;
  readonly dataType: string;
  readonly componentType: string;
  readonly required: boolean;
  readonly readonly: boolean;
  readonly visible: boolean;
  readonly formatterType: string | null;
  readonly displayOrder: number;
}
