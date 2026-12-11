import { parseJournalJson, positiveId, totals, yen } from './journal-json';

describe('journal decimal transport',()=>{
  it('preserves 17-digit money before JSON number coercion',()=>{
    const parsed=parseJournalJson<{debitAmount:string;id:number}>('{"debitAmount":99999999999999999.00,"id":1}');
    expect(parsed.debitAmount).toBe('99999999999999999.00');expect(yen(parsed.debitAmount)).toBe('99999999999999999');
  });
  it('preserves text that looks like JSON or financial keys',()=>{
    const source={description:'"debitAmount": 99999999999999999, \\ quote',debitAmount:'100'};
    expect(parseJournalJson(JSON.stringify(source))).toEqual(source);
  });
  it('handles decimal exponents exactly',()=>{
    expect(parseJournalJson<{rate:string}>('{"rate":1e-6}').rate).toBe('0.000001');
    expect(parseJournalJson<{debitAmount:string}>('{"debitAmount":1e16}').debitAmount).toBe('10000000000000000');
  });
  it('rejects unsafe IDs rather than navigating with a rounded ID',()=>{
    expect(()=>parseJournalJson('{"id":9007199254740993}')).toThrow();
    expect(()=>positiveId('9007199254740993')).toThrow();
  });
  it('rejects malformed or duplicate-key JSON',()=>{
    for(const json of ['{"id":1,"id":2}','{"id":01}','{"id":1} trailing','[1,]'])
      expect(()=>parseJournalJson(json)).toThrow();
  });
  it('does not pollute prototypes',()=>{
    const parsed=parseJournalJson<Record<string,unknown>>('{"__proto__":{"polluted":true}}');
    expect(Object.getPrototypeOf(parsed)).toBeNull();
    expect(Object.hasOwn({},'polluted')).toBe(false);
  });
  it('sums large amounts without floating point and allows a negative difference',()=>{
    const result=totals([{debitAmount:'99999999999999999',creditAmount:'0'},{debitAmount:'1',creditAmount:'0'}]);
    expect(result?.debitTotal).toBe('100000000000000000');
    expect(totals([{debitAmount:'0',creditAmount:'60'}])?.balanceDifference).toBe('-60');
  });
  it('rejects fractional yen, negative entry amounts and excessive digits',()=>{
    for(const value of ['0.01','-1','100000000000000000','1e3',100])
      expect(()=>yen(value)).toThrow();
    expect(yen('100.00')).toBe('100');expect(totals([{debitAmount:'x',creditAmount:'0'}])).toBeNull();
  });
});
