import { NodeType } from './node-type.model';

export interface LayoutNodeDefinition {
  readonly nodeType: NodeType;
  readonly key: string;
  readonly parentKey: string | null;
  readonly displayOrder: number;

  readonly label: string | null;
  readonly fieldKey: string | null;
  readonly dataPath: string | null;

  readonly visible: boolean;
  readonly readonly: boolean;
  readonly componentType: string | null;
}
