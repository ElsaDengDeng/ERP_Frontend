import { FieldDefinition } from '../../../../metadata/models/field-definition.model';
import { SelectOption } from '../../../../shared/models/select-option.model';
import { JournalOption, JournalOptions, JournalView } from '../models/journal.model';

const categories = {
  fiscalPeriodId:'fiscalPeriods',accountId:'accounts',subAccountId:'subAccounts',taxCodeId:'taxCodes',
  customerId:'customers',supplierId:'suppliers',bankAccountId:'bankAccounts',
} as const;
const money = new Set(['debitAmount','creditAmount']);
export function fieldsForJournal(fields: readonly FieldDefinition[],edit: boolean): ReadonlyMap<string,FieldDefinition> {
  return new Map(fields.map(f=>[f.fieldKey,{...f,readonly:!edit||f.readonly,
    componentType:money.has(f.fieldKey)?'TEXT':f.componentType}]));
}
export function optionsForJournal(bundle: JournalOptions | null): ReadonlyMap<string,readonly SelectOption[]> {
  return new Map(Object.entries(categories).map(([key,category])=>[key,
    (bundle?.[category]??[]).filter(o=>o.selectable).map(o=>({value:o.id,label:o.code+' '+o.name}))]));
}
export function rowOptions(bundle: JournalOptions | null,rows: readonly {accountId: number | null}[]):
  ReadonlyMap<string,readonly SelectOption[]> {
  const map = new Map<string,readonly SelectOption[]>();
  rows.forEach((row,index)=>{
    for (const [field,category] of [['subAccountId','subAccounts'],['bankAccountId','bankAccounts']] as const) {
      map.set('lines.'+index+'.'+field,(bundle?.[category]??[])
        .filter(o=>o.selectable&&o.accountId===row.accountId)
        .map(o=>({value:o.id,label:o.code+' '+o.name})));
    }
  });
  return map;
}
export function journalDisplay(journal: JournalView,bundle: JournalOptions | null): Record<string,unknown> {
  const label=(field: keyof typeof categories,id: number | null): string | null => {
    if(id===null) return null;
    const match: JournalOption | undefined = bundle?.[categories[field]].find(o=>o.id===id);
    return match ? match.code+' '+match.name : '#'+id;
  };
  return {...journal,fiscalPeriodId:label('fiscalPeriodId',journal.fiscalPeriodId),
    lines:journal.lines.map(line=>({...line,...Object.fromEntries(
      Object.keys(categories).filter(key=>key!=='fiscalPeriodId').map(key=>[key,
        label(key as keyof typeof categories,line[key as keyof typeof line] as number|null)]))}))};
}
