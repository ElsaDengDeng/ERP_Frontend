// HttpClientのJSON変換より前に金額を文字列として読む。17桁の円をNumberへ変換しない。
const decimalKeys = new Set(['debitAmount', 'creditAmount', 'debitTotal', 'creditTotal', 'balanceDifference', 'taxRateSnapshot', 'rate']);
function plainDecimal(token: string): string {
  const parts = /^(-?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(token);
  if (!parts) throw new Error('数値形式が不正です。');
  const exponent = Number(parts[4] ?? 0);
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 100) throw new Error('数値が範囲外です。');
  const digits = parts[2] + (parts[3] ?? '');
  const point = parts[2].length + exponent;
  return parts[1] + (point <= 0 ? '0.' + '0'.repeat(-point) + digits
    : point >= digits.length ? digits + '0'.repeat(point - digits.length)
      : digits.slice(0, point) + '.' + digits.slice(point));
}
export function parseJournalJson<T>(text: string): T {
  if (text.length > 5_000_000) throw new Error('応答が大きすぎます。');
  let i = 0;
  const ws = (): void => { while (i < text.length && /[\t\r\n ]/.test(text[i])) i++; };
  const string = (): string => {
    const start = i++;
    while (i < text.length) {
      if (text[i] === '\\') { i += 2; continue; }
      if (text[i++] === '"') return JSON.parse(text.slice(start, i)) as string;
    }
    throw new Error('JSON文字列が不正です。');
  };
  const value = (key: string | undefined, depth: number): unknown => {
    if (depth > 64) throw new Error('JSONの階層が深すぎます。');
    ws();
    if (text[i] === '"') return string();
    if (text[i] === '{') {
      i++; ws();
      const result: Record<string, unknown> = Object.create(null);
      if (text[i] === '}') { i++; return result; }
      while (true) {
        ws(); if (text[i] !== '"') throw new Error('JSONキーが不正です。');
        const name = string(); ws();
        if (Object.hasOwn(result, name)) throw new Error('JSONキーが重複しています。');
        if (text[i++] !== ':') throw new Error('JSONが不正です。');
        result[name] = value(name, depth + 1); ws();
        if (text[i] === '}') { i++; return result; }
        if (text[i++] !== ',') throw new Error('JSONが不正です。');
      }
    }
    if (text[i] === '[') {
      i++; ws(); const result: unknown[] = [];
      if (text[i] === ']') { i++; return result; }
      while (true) {
        result.push(value(undefined, depth + 1)); ws();
        if (text[i] === ']') { i++; return result; }
        if (text[i++] !== ',') throw new Error('JSONが不正です。');
      }
    }
    for (const [literal, result] of [['true', true], ['false', false], ['null', null]] as const) {
      if (text.startsWith(literal, i)) { i += literal.length; return result; }
    }
    const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(i));
    if (!match) throw new Error('JSON値が不正です。');
    i += match[0].length;
    if (key && decimalKeys.has(key)) return plainDecimal(match[0]);
    const number = Number(match[0]);
    if (!Number.isSafeInteger(number)) throw new Error('ID・件数・版番号が安全に扱える範囲を超えています。');
    return number;
  };
  const result = value(undefined, 0); ws();
  if (i !== text.length) throw new Error('JSON末尾が不正です。');
  return result as T;
}
export function yen(value: unknown, maxDigits = 17): string {
  if (typeof value !== 'string' || !new RegExp('^\\d{1,' + maxDigits + '}(?:\\.0{1,2})?$').test(value))
    throw new Error('金額は整数円で入力してください。');
  return BigInt(value.split('.')[0]).toString();
}
export function totals(lines: readonly { debitAmount: unknown; creditAmount: unknown }[]): { debitTotal: string; creditTotal: string; balanceDifference: string } | null {
  try {
    const debit = lines.reduce((sum, l) => sum + BigInt(yen(l.debitAmount)), 0n);
    const credit = lines.reduce((sum, l) => sum + BigInt(yen(l.creditAmount)), 0n);
    return { debitTotal: debit.toString(), creditTotal: credit.toString(), balanceDifference: (debit - credit).toString() };
  } catch { return null; }
}
export function positiveId(value: unknown): number {
  const number = typeof value === 'string' && /^[1-9]\d*$/.test(value) ? Number(value) : value;
  if (typeof number !== 'number' || !Number.isSafeInteger(number) || number <= 0) throw new Error('IDが不正です。');
  return number;
}
