import { Injectable } from '@angular/core';

import { LayoutNode } from '../layout-tree/layout-node.model';
import { LayoutNodeDefinition } from '../models/layout-node-definition.model';

interface MutableLayoutNode extends LayoutNode {
  key: string;
  nodeType: LayoutNodeDefinition['nodeType'];
  label?: string;
  fieldKey?: string;
  dataPath?: string;
  componentType?: string;
  readonly: boolean;
  displayOrder: number;
  children: MutableLayoutNode[];
}

@Injectable({ providedIn: 'root' })
export class LayoutTreeBuilderService {
  build(definitions: readonly LayoutNodeDefinition[]): LayoutNode {
    const visibleDefinitions = definitions.filter((definition) => definition.visible);
    const nodes = new Map<string, MutableLayoutNode>();

    for (const definition of visibleDefinitions) {
      if (nodes.has(definition.key)) {
        throw new Error(`Layout Node keyが重複しています: ${definition.key}`);
      }

      nodes.set(definition.key, {
        key: definition.key,
        nodeType: definition.nodeType,
        label: definition.label ?? undefined,
        fieldKey: definition.fieldKey ?? undefined,
        dataPath: definition.dataPath ?? undefined,
        componentType: definition.componentType ?? undefined,
        readonly: definition.readonly,
        displayOrder: definition.displayOrder,
        children: [],
      });
    }

    const roots: MutableLayoutNode[] = [];
    for (const definition of visibleDefinitions) {
      const node = nodes.get(definition.key)!;

      if (definition.parentKey === null) {
        roots.push(node);
        continue;
      }

      const parent = nodes.get(definition.parentKey);
      if (!parent) {
        throw new Error(`親Layout Nodeが存在しません: ${definition.parentKey}`);
      }

      parent.children.push(node);
    }

    if (roots.length !== 1 || roots[0].nodeType !== 'ROOT') {
      throw new Error('Layout MetadataにはROOT Nodeが1件必要です。');
    }

    return this.toReadonlyNode(roots[0], new Set<string>());
  }

  private toReadonlyNode(
    node: MutableLayoutNode,
    ancestors: ReadonlySet<string>,
  ): LayoutNode {
    if (ancestors.has(node.key)) {
      throw new Error(`Layout Nodeが循環参照しています: ${node.key}`);
    }

    const nextAncestors = new Set(ancestors);
    nextAncestors.add(node.key);

    return {
      key: node.key,
      nodeType: node.nodeType,
      label: node.label,
      fieldKey: node.fieldKey,
      dataPath: node.dataPath,
      componentType: node.componentType,
      readonly: node.readonly,
      children: [...node.children]
        .sort((left, right) => left.displayOrder - right.displayOrder)
        .map((child) => this.toReadonlyNode(child, nextAncestors)),
    };
  }
}
