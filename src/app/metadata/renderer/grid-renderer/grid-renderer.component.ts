import {
  Component,
  computed,
  inject,
  input,
} from '@angular/core';

import { LayoutNode } from '../../layout-tree/layout-node.model';
import { FieldDefinition } from '../../models/field-definition.model';
import { ValueResolverService } from '../../services/value-resolver.service';
import { FieldRendererComponent } from '../field-renderer/field-renderer.component';
import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { SelectOption } from '../../../shared/models/select-option.model';

@Component({
  selector: 'app-grid-renderer',
  imports: [FieldRendererComponent],
  templateUrl: './grid-renderer.component.html',
  styleUrl: './grid-renderer.component.scss',
})
export class GridRendererComponent {
  readonly rowSelectOptions = input<ReadonlyMap<string, readonly SelectOption[]>>(new Map());
  readonly formGroup =
    input<FormGroup | undefined>(undefined);

  readonly selectOptions = input<
    ReadonlyMap<string, readonly SelectOption[]>
  >(new Map());


  readonly node = input.required<LayoutNode>();

  readonly fieldDefinitions =
    input.required<ReadonlyMap<string, FieldDefinition>>();

  readonly dataContext = input.required<unknown>();

  private readonly resolver = inject(ValueResolverService);

  protected readonly columns = computed(() =>
    this.node().children.filter(
      (child) =>
        child.nodeType === 'FIELD' &&
        child.fieldKey,
    ),
  );

  protected readonly rows = computed<readonly unknown[]>(
    () => {
      const value = this.resolver.resolvePath(
        this.dataContext(),
        this.node().dataPath,
      );

      return Array.isArray(value) ? value : [];
    },
  );

  protected field(
    node: LayoutNode,
  ): FieldDefinition | undefined {
    return node.fieldKey
      ? this.fieldDefinitions().get(node.fieldKey)
      : undefined;
  }

  protected control(
    column: LayoutNode,
    rowIndex: number,
  ): FormControl | null {
    const dataPath = this.node().dataPath;
    const fieldKey = column.fieldKey;

    if (!dataPath || !fieldKey) {
      return null;
    }

    const rows = this.formGroup()?.get(dataPath);

    if (!(rows instanceof FormArray)) {
      return null;
    }

    const control = rows.at(rowIndex).get(fieldKey);

    return control instanceof FormControl
      ? control
      : null;
  }

  protected options(
    column: LayoutNode,
    rowIndex: number,
  ): readonly SelectOption[] {
    const path = [this.node().dataPath, rowIndex, column.fieldKey].join('.');
    if (this.rowSelectOptions().has(path)) return this.rowSelectOptions().get(path)!;
    return column.fieldKey
      ? this.selectOptions().get(column.fieldKey) ?? []
      : [];
  }
}
