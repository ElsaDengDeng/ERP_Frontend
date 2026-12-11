import { FieldDefinition } from './field-definition.model';
import { LayoutDefinition } from './layout-definition.model';
import { LayoutNodeDefinition } from './layout-node-definition.model';

export interface LayoutMetadataResponse {
  readonly definition: LayoutDefinition;
  readonly nodes: readonly LayoutNodeDefinition[];
  readonly fields: readonly FieldDefinition[];
}
