import { Component, computed, input, signal } from '@angular/core';
import { FormArray, FormControl, ReactiveFormsModule } from '@angular/forms';
import { JournalLineForm } from '../../application/journal-editor.form';
import { JournalLine, JournalLineInput, JournalOptions, JournalOption, JournalView } from '../../models/journal.model';
import { formatJpy, JournalJpyPipe } from '../../adapters/journal-money';
import { JournalMoneyInputDirective } from '../../adapters/journal-money-input.directive';

type ColumnKey = keyof JournalLineInput | 'taxRateSnapshot';
type OptionGroup = keyof JournalOptions;
interface Column { key: ColumnKey; label: string; width: number; kind: 'number'|'text'|'money'|'select'|'rate'|'date'; group?: OptionGroup; }

@Component({
  selector: 'app-journal-lines-table',
  imports: [ReactiveFormsModule, JournalJpyPipe, JournalMoneyInputDirective],
  templateUrl: './journal-lines-table.component.html',
  styleUrl: './journal-lines-table.component.scss',
})
export class JournalLinesTableComponent {
  readonly journal = input<JournalView|null>(null);
  readonly rows = input.required<FormArray<JournalLineForm>>();
  readonly editing = input(false);
  readonly options = input<JournalOptions|null>(null);
  readonly summary = input<{debitTotal: string; creditTotal: string; balanceDifference: string}|null>(null);
  readonly columns: readonly Column[] = [
    {key:'lineNo',label:'行番号',width:64,kind:'number'},
    {key:'accountId',label:'勘定科目',width:180,kind:'select',group:'accounts'},
    {key:'subAccountId',label:'補助科目',width:160,kind:'select',group:'subAccounts'},
    {key:'lineDescription',label:'明細摘要',width:240,kind:'text'},
    {key:'debitAmount',label:'借方金額（JPY）',width:160,kind:'money'},
    {key:'creditAmount',label:'貸方金額（JPY）',width:160,kind:'money'},
    {key:'taxCodeId',label:'税区分',width:140,kind:'select',group:'taxCodes'},
    {key:'taxRateSnapshot',label:'税率',width:96,kind:'rate'},
    {key:'customerId',label:'顧客',width:180,kind:'select',group:'customers'},
    {key:'supplierId',label:'仕入先',width:180,kind:'select',group:'suppliers'},
    {key:'bankAccountId',label:'銀行口座',width:180,kind:'select',group:'bankAccounts'},
    {key:'dueDate',label:'期日',width:144,kind:'date'},
  ];
  readonly widths = signal(this.columns.map(column => column.width));
  readonly tableWidth = computed(() => this.widths().reduce((sum, width) => sum + width, 0));
  private drag: {index: number; pointer: number; x: number; width: number}|null = null;
  resetWidths(): void { this.widths.set(this.columns.map(column => column.width)); }
  private setWidth(index: number, value: number): void {
    this.widths.update(widths => widths.map((width, i) => i === index ? Math.max(48, Math.min(800, Math.round(value))) : width));
  }
  startResize(event: PointerEvent, index: number): void {
    if (event.button !== 0) return;
    event.preventDefault();
    this.drag = {index, pointer: event.pointerId, x: event.clientX, width: this.widths()[index]};
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  }
  resize(event: PointerEvent): void {
    if (this.drag?.pointer === event.pointerId) this.setWidth(this.drag.index, this.drag.width + event.clientX - this.drag.x);
  }
  stopResize(event: PointerEvent): void {
    if (this.drag?.pointer !== event.pointerId) return;
    this.drag = null;
    const handle = event.currentTarget as HTMLElement;
    if (handle.hasPointerCapture?.(event.pointerId)) handle.releasePointerCapture(event.pointerId);
  }
  resizeKey(event: KeyboardEvent, index: number): void {
    const step = event.shiftKey ? 40 : 8;
    const width = event.key === 'ArrowLeft' ? this.widths()[index] - step
      : event.key === 'ArrowRight' ? this.widths()[index] + step
      : event.key === 'Home' ? 48 : event.key === 'End' ? 800 : null;
    if (width !== null) { event.preventDefault(); this.setWidth(index, width); }
  }
  resetColumn(index: number): void { this.setWidth(index, this.columns[index].width); }
  control(row: JournalLineForm, key: ColumnKey): FormControl {
    const control = row.get(key);
    if (!(control instanceof FormControl)) throw new Error('仕訳明細の入力項目がありません。');
    return control;
  }
  choices(column: Column, row: JournalLineForm): readonly JournalOption[] {
    return (column.group ? this.options()?.[column.group] ?? [] : []).filter(option =>
      option.selectable && (!['subAccounts','bankAccounts'].includes(column.group ?? '') || option.accountId === row.controls.accountId.value));
  }
  missingChoice(column: Column, row: JournalLineForm): boolean {
    const value = this.control(row, column.key).value;
    return value !== null && !this.choices(column, row).some(option => option.id === value);
  }
  optionLabel(column: Column, id: unknown): string {
    if (id === null || id === undefined) return '—';
    const option = column.group ? this.options()?.[column.group].find(option => option.id === id) : undefined;
    return option ? option.code + ' ' + option.name : '#' + id;
  }
  display(column: Column, line: JournalLine): string {
    const value = line[column.key];
    if (column.kind === 'money') return formatJpy(value);
    if (column.kind === 'select') return this.optionLabel(column, value);
    return value === null || value === '' ? '—' : column.kind === 'date' ? String(value).replaceAll('-', '/') : String(value);
  }
  rate(row: JournalLineForm): string {
    const id = row.controls.taxCodeId.value;
    if (id === null) return '—';
    return this.options()?.taxCodes.find(option => option.id === id)?.rate
      ?? this.journal()?.lines.find(line => line.lineNo === row.controls.lineNo.value && line.taxCodeId === id)?.taxRateSnapshot ?? '—';
  }
}
