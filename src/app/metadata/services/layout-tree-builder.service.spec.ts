import { TestBed } from '@angular/core/testing';

import { LayoutNodeDefinition } from '../models/layout-node-definition.model';
import { LayoutTreeBuilderService } from './layout-tree-builder.service';

describe('LayoutTreeBuilderService', () => {
  it('builds and orders a tree without business data', () => {
    const service = TestBed.inject(LayoutTreeBuilderService);
    const definitions: readonly LayoutNodeDefinition[] = [
      definition('root', 'ROOT', null, 0),
      definition('second', 'FIELD', 'root', 20, 'second'),
      definition('first', 'FIELD', 'root', 10, 'first'),
    ];

    const tree = service.build(definitions);

    expect(tree.children.map((child) => child.key)).toEqual(['first', 'second']);
  });

  function definition(
    key: string,
    nodeType: LayoutNodeDefinition['nodeType'],
    parentKey: string | null,
    displayOrder: number,
    fieldKey: string | null = null,
  ): LayoutNodeDefinition {
    return {
		key,
		label: null,
		nodeType,
      parentKey,
      displayOrder,
      fieldKey,
      dataPath: null,
      visible: true,
      readonly: true,
      componentType: null,
    };
  }
});
