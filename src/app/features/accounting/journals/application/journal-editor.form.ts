import { FormArray, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { JournalDraft, JournalLineInput, JournalOptions, JournalView } from '../models/journal.model';
import { positiveId, totals, yen } from '../adapters/journal-json';
import { formatJpy } from '../adapters/journal-money';

const integer: ValidatorFn = c => c.value===null || (Number.isSafeInteger(c.value)&&c.value>0) ? null : {integer:true};
const money: ValidatorFn = c => {try {yen(c.value); return null;} catch {return {yen:true};}};
const rowRule: ValidatorFn = c => {
  const r=c.getRawValue() as Record<string,unknown>;
  try {
    const debit=BigInt(yen(r['debitAmount'])), credit=BigInt(yen(r['creditAmount']));
    if ((debit>0n)===(credit>0n)) return {oneSide:true};
  } catch {return {yen:true};}
  return r['customerId']!==null&&r['supplierId']!==null ? {partner:true} : null;
};
const uniqueLines: ValidatorFn = c => {
  const rows=c.getRawValue() as {lineNo:number}[];
  return new Set(rows.map(row=>row.lineNo)).size===rows.length ? null : {duplicateLineNo:true};
};
export function journalLineForm(input?: JournalLineInput) {
  return new FormGroup({
    lineNo:new FormControl(input?.lineNo??1,{nonNullable:true,validators:[Validators.required,integer,Validators.max(2147483647)]}),
    accountId:new FormControl<number|null>(input?.accountId??null,{validators:[Validators.required,integer]}),
    subAccountId:new FormControl<number|null>(input?.subAccountId??null,{validators:[integer]}),
    lineDescription:new FormControl(input?.lineDescription??'',{nonNullable:true,validators:[Validators.maxLength(500)]}),
    debitAmount:new FormControl(input?.debitAmount??'0',{nonNullable:true,validators:[money]}),
    creditAmount:new FormControl(input?.creditAmount??'0',{nonNullable:true,validators:[money]}),
    taxCodeId:new FormControl<number|null>(input?.taxCodeId??null,{validators:[integer]}),
    customerId:new FormControl<number|null>(input?.customerId??null,{validators:[integer]}),
    supplierId:new FormControl<number|null>(input?.supplierId??null,{validators:[integer]}),
    bankAccountId:new FormControl<number|null>(input?.bankAccountId??null,{validators:[integer]}),
    dueDate:new FormControl(input?.dueDate??'',{nonNullable:true}),
  },{validators:[rowRule]});
}
export type JournalLineForm=ReturnType<typeof journalLineForm>;
export function localDate(): string {
  const d=new Date();
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
export class JournalEditorForm {
  readonly form=new FormGroup({
    journalNo:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.pattern(/^[A-Za-z0-9_-]{1,40}$/)]}),
    fiscalPeriodId:new FormControl<number|null>(null,{validators:[Validators.required,integer]}),
    documentDate:new FormControl(localDate(),{nonNullable:true,validators:[Validators.required]}),
    postingDate:new FormControl(localDate(),{nonNullable:true,validators:[Validators.required]}),
    description:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.pattern(/\S/),Validators.maxLength(500)]}),
    lines:new FormArray<JournalLineForm>([],{validators:[Validators.maxLength(200),uniqueLines]}),
  });
  private readonly subscriptions=new Map<JournalLineForm,Subscription>();
  get lines(): FormArray<JournalLineForm> { return this.form.controls.lines; }
  add(input?: JournalLineInput): void {
    if(this.lines.length>=200) return;
    const next=Math.max(0,...this.lines.controls.map(row=>row.controls.lineNo.value))+1;
    const row=journalLineForm(input);
    if(!input) row.controls.lineNo.setValue(next,{emitEvent:false});
    this.subscriptions.set(row,row.controls.accountId.valueChanges.subscribe(()=>{
      row.patchValue({subAccountId:null,bankAccountId:null});
    }));
    this.lines.push(row); this.form.markAsDirty();
  }
  remove(index: number): void {
    const row=this.lines.at(index); if(!row) return;
    this.subscriptions.get(row)?.unsubscribe(); this.subscriptions.delete(row);
    this.lines.removeAt(index); this.form.markAsDirty();
  }
  load(view: JournalView | null): void {
    this.dispose(); this.lines.clear({emitEvent:false}); this.form.enable({emitEvent:false});
    this.form.reset({
      journalNo:view?.journalNo??'',fiscalPeriodId:view?.fiscalPeriodId??null,
      documentDate:view?.documentDate??localDate(),postingDate:view?.postingDate??localDate(),description:view?.description??'',
    },{emitEvent:false});
    view?.lines.forEach(row=>this.add({...row,debitAmount:yen(row.debitAmount),creditAmount:yen(row.creditAmount)}));
    this.form.markAsPristine(); this.form.markAsUntouched(); this.form.updateValueAndValidity();
  }
  draft(): JournalDraft {
    this.form.markAllAsTouched();
    if(this.form.invalid||this.form.disabled) throw new Error('必須項目・行番号・借貸・取引先の入力を確認してください。');
    const raw=this.form.getRawValue();
    return {...raw,fiscalPeriodId:positiveId(raw.fiscalPeriodId),description:raw.description.trim(),
      lines:raw.lines.map(row=>({...row,accountId:positiveId(row.accountId),
        debitAmount:yen(row.debitAmount),creditAmount:yen(row.creditAmount),
        lineDescription:row.lineDescription.trim()||null,dueDate:row.dueDate||null}))};
  }
  context(view: JournalView | null,options: JournalOptions | null): Record<string,unknown> {
    const raw=this.form.getRawValue(), total=totals(raw.lines);
    return {...view,...raw,currencyCode:'JPY',sourceType:view?.sourceType??'MANUAL',status:view?.status??'DRAFT',
      postedAt:view?.postedAt??null,postedBy:view?.postedBy??null,
      debitTotal:total?formatJpy(total.debitTotal):'未確定',creditTotal:total?formatJpy(total.creditTotal):'未確定',balanceDifference:total?formatJpy(total.balanceDifference):'未確定',
      lines:raw.lines.map(row=>({...row,taxRateSnapshot:options?.taxCodes.find(t=>t.id===row.taxCodeId)?.rate??
        view?.lines.find(l=>l.lineNo===row.lineNo&&l.taxCodeId===row.taxCodeId)?.taxRateSnapshot??null}))};
  }
  dispose(): void { this.subscriptions.forEach(s=>s.unsubscribe()); this.subscriptions.clear(); }
}
