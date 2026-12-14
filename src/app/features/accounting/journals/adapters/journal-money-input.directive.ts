import { Directive, ElementRef, forwardRef, HostListener, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { formatJpy } from './journal-money';

@Directive({
  selector: 'input[journalMoneyInput]',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => JournalMoneyInputDirective), multi: true }],
})
export class JournalMoneyInputDirective implements ControlValueAccessor {
  private readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private raw = '';
  private change: (value: string) => void = () => {};
  private touched: () => void = () => {};
  writeValue(value: unknown): void {
    this.raw = typeof value === 'string' ? value : '';
    const formatted = formatJpy(this.raw);
    this.element.value = formatted === '—' ? this.raw : formatted;
  }
  registerOnChange(fn: (value: string) => void): void { this.change = fn; }
  registerOnTouched(fn: () => void): void { this.touched = fn; }
  setDisabledState(disabled: boolean): void { this.element.disabled = disabled; }
  @HostListener('focus') focus(): void { this.element.value = this.raw; }
  @HostListener('input') input(): void {
    this.raw = this.element.value.replaceAll(',', '').trim();
    this.change(this.raw);
  }
  @HostListener('blur') blur(): void {
    const value = this.element.value.replaceAll(',', '').trim();
    if (value !== this.raw) { this.raw = value; this.change(value); }
    const formatted = formatJpy(this.raw);
    if (formatted !== '—') this.element.value = formatted;
    this.touched();
  }
}
