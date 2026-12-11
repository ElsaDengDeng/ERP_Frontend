import { NodeType } from '../models/node-type.model';

export interface LayoutNode {
  readonly key: string;
  readonly nodeType: NodeType;

  readonly label?: string;
  readonly fieldKey?: string;
  readonly dataPath?: string;
  readonly componentType?: string;
  readonly readonly: boolean;

  readonly children: readonly LayoutNode[];
}
