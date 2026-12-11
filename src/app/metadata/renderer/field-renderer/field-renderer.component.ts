import {
  Component,
  computed,
  inject,
  input,
} from '@angular/core';

import { LayoutNode } from '../../layout-tree/layout-node.model';
import { FieldDefinition } from '../../models/field-definition.model';
import { ValueResolverService } from '../../services/value-resolver.service';
import { RendererFactory } from '../renderer-factory.service';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { SelectOption } from '../../../shared/models/select-option.model';
@Component({
  selector: 'app-field-renderer',
  imports: [
    ReactiveFormsModule
  ],
  templateUrl: './field-renderer.component.html',
  styleUrl: './field-renderer.component.scss',
})
export class FieldRendererComponent {
  readonly node = input.required<LayoutNode>();

  readonly fieldDefinitions =
    input.required<ReadonlyMap<string, FieldDefinition>>();

  readonly dataContext = input.required<unknown>();


  // RendererFactoryを注入。
  readonly rendererFactory = inject(RendererFactory);

  readonly control =
    input<FormControl<unknown> | null>(null);

  readonly options =
    input<readonly SelectOption[]>([]);

  /**
   * GRIDでは列見出しがtheadに表示されるためfalseにする。
   */
  readonly showLabel = input(true);

  private readonly resolver = inject(ValueResolverService);

  protected readonly field = computed(() => {
    const fieldKey = this.node().fieldKey;

    return fieldKey
      ? this.fieldDefinitions().get(fieldKey)
      : undefined;
  });

  protected readonly value = computed(() => {
    const node = this.node();

    if (!node.fieldKey) {
      return undefined;
    }

    return this.resolver.resolve(
      this.dataContext(),
      node.dataPath,
      node.fieldKey,
    );
  });

  protected readonly displayValue = computed(() => {
    const value = this.value();
    const formatter = this.field()?.formatterType;

    if (
      value === null ||
      value === undefined ||
      value === ''
    ) {
      return '—';
    }

    if (
      formatter === 'DATE' &&
      typeof value === 'string'
    ) {
      return value.replaceAll('-', '/');
    }

    if (
      ['CURRENCY', 'NUMBER', 'QUANTITY'].includes(
        formatter ?? '',
      ) &&
      typeof value === 'number'
    ) {
      return new Intl.NumberFormat('ja-JP', {
        maximumFractionDigits: 4,
      }).format(value);
    }

    return String(value);
  });
}
