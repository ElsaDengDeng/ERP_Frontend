import { Component, computed, inject, input, output } from '@angular/core';

import { LayoutNode } from '../layout-tree/layout-node.model';
import { FieldDefinition } from '../models/field-definition.model';
import { ValueResolverService } from '../services/value-resolver.service';

@Component({
  selector: 'app-metadata-table',
  templateUrl: './metadata-table.component.html',
  styleUrl: './metadata-table.component.scss',
})
export class MetadataTableComponent {
  readonly fields = input.required<readonly FieldDefinition[]>();
  readonly rows = input.required<readonly unknown[]>();
  readonly layoutTree = input.required<LayoutNode>();

  /**
   * 行遷移を有効にする画面だけtrueを渡す。
   */
  readonly rowNavigationEnabled = input(false);
  readonly emptyMessage = input('製品発注データはありません。');

  /**
   * RendererはBusiness IDを解釈せず、
   * 選択された行番号だけを通知する。
   */
  readonly rowActivated = output<number>();

  private readonly valueResolver = inject(ValueResolverService);

  protected activateRow(
    rowIndex: number,
  ): void {
    if (!this.rowNavigationEnabled()) {
      return;
    }

    this.rowActivated.emit(rowIndex);
  }


  protected activateRowByKeyboard(
    event: Event,
    rowIndex: number,
  ): void {
    if (!this.rowNavigationEnabled()) {
      return;
    }
    event.preventDefault();
    this.rowActivated.emit(rowIndex);
  }

  protected readonly columns = computed(() => {
    const grid = this.findFirstGrid(this.layoutTree());
    const fieldsByKey = new Map(
      this.fields().map((field) => [field.fieldKey, field]),
    );

    return (grid?.children ?? [])
      .filter((node) => node.nodeType === 'FIELD' && node.fieldKey)
      .map((node) => fieldsByKey.get(node.fieldKey!))
      .filter((field): field is FieldDefinition => field !== undefined && field.visible);
  });

  protected displayValue(row: unknown, field: FieldDefinition): string {
    const value = this.valueResolver.resolve(row, null, field.fieldKey);

    if (value === null || value === undefined || value === '') {
      return '—';
    }

    if (field.formatterType === 'DATE' && typeof value === 'string') {
      return value.replaceAll('-', '/');
    }

    return String(value);
  }

  protected isStatus(field: FieldDefinition): boolean {
    return field.formatterType === 'STATUS';
  }

  private findFirstGrid(node: LayoutNode): LayoutNode | undefined {
    if (node.nodeType === 'GRID') {
      return node;
    }

    for (const child of node.children) {
      const grid = this.findFirstGrid(child);
      if (grid) {
        return grid;
      }
    }

    return undefined;
  }
  
}

