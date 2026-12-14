import { Pipe, PipeTransform } from '@angular/core';

/** SQL decimalをNumberに変換せず、表示だけ3桁区切り・小数2桁にする。 */
export function formatJpy(value: unknown): string {
  if (typeof value === 'bigint') value = value.toString();
  if (typeof value === 'number' && Number.isSafeInteger(value)) value = String(value);
  if (typeof value !== 'string' || value.length > 200) return '—';
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) return '—';
  const whole = BigInt(match[2]).toString();
  const fraction = (match[3] ?? '').padEnd(2, '0');
  const sign = match[1] && (whole !== '0' || fraction !== '00') ? '-' : '';
  return sign + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + fraction;
}

@Pipe({ name: 'journalJpy', standalone: true })
export class JournalJpyPipe implements PipeTransform {
  transform(value: unknown): string { return formatJpy(value); }
}
