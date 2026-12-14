import { TestBed } from '@angular/core/testing';
import { JournalLinesTableComponent } from './journal-lines-table.component';
import { JournalEditorForm } from '../../application/journal-editor.form';
import { JournalView, JournalOptions } from '../../models/journal.model';

const journal: JournalView={
  id:1,journalNo:'TABLE',fiscalPeriodId:1,documentDate:'2026-12-11',postingDate:'2026-12-11',description:'検証',
  currencyCode:'JPY',sourceType:'MANUAL',status:'DRAFT',approvalStatus:'NOT_SUBMITTED',financialRevision:1,
  approvedRevision:null,version:'0000000000000001',submittedBy:null,approvedBy:null,postedAt:null,postedBy:null,
  originalJournalId:null,reversalReason:null,debitTotal:'99999999999999999',creditTotal:'99999999999999999',balanceDifference:'0',
  lines:[{id:1,lineNo:1,accountId:1,subAccountId:10,lineDescription:'摘要',debitAmount:'99999999999999999',creditAmount:'0',
    taxCodeId:null,taxRateSnapshot:null,customerId:null,supplierId:null,bankAccountId:1001,dueDate:null}],
};
const option=(id:number,code:string,accountId:number|null=null)=>({id,code,name:code,accountId,selectable:true,rate:null});
const options: JournalOptions={fiscalPeriods:[],accounts:[option(1,'1000'),option(2,'2000')],
  subAccounts:[option(10,'SUB1',1),option(20,'SUB2',2)],bankAccounts:[option(1001,'BANK1',1),option(1002,'BANK2',2)],
  taxCodes:[],customers:[],suppliers:[]};
function setup(editing=false){
  const editor=new JournalEditorForm(); editor.load(journal);
  const fixture=TestBed.createComponent(JournalLinesTableComponent);
  fixture.componentRef.setInput('journal',journal); fixture.componentRef.setInput('rows',editor.lines);
  fixture.componentRef.setInput('editing',editing); fixture.componentRef.setInput('options',options);
  fixture.componentRef.setInput('summary',{debitTotal:journal.debitTotal,creditTotal:journal.creditTotal,balanceDifference:'0'});
  fixture.detectChanges();
  return {fixture,editor,component:fixture.componentInstance,element:fixture.nativeElement as HTMLElement};
}
describe('Dedicated journal detail table',()=>{
  it('formats every monetary cell and footer without changing the stored values',()=>{
    const {fixture,editor,element}=setup();
    const cells=[...element.querySelectorAll('tbody td.money,tfoot td.money')];
    expect(cells.map(cell=>cell.textContent?.trim())).toEqual([
      '99,999,999,999,999,999.00','0.00','99,999,999,999,999,999.00','99,999,999,999,999,999.00']);
    expect(element.querySelector('.difference')?.textContent).toContain('0.00');
    expect(editor.lines.at(0).controls.debitAmount.value).toBe('99999999999999999');
    fixture.destroy(); editor.dispose();
  });
  it('shrinks and expands columns using keyboard, pointer movement and reset',()=>{
    const {fixture,editor,component,element}=setup();
    const handle=element.querySelector('.column-resizer') as HTMLButtonElement;
    handle.dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}));
    fixture.detectChanges(); expect(component.widths()[0]).toBe(48);
    expect((element.querySelector('col') as HTMLElement).style.width).toBe('48px');
    component.startResize({button:0,pointerId:1,clientX:100,preventDefault:()=>{},currentTarget:handle} as unknown as PointerEvent,0);
    component.resize({pointerId:1,clientX:180} as PointerEvent); expect(component.widths()[0]).toBe(128);
    component.resize({pointerId:1,clientX:-1000} as PointerEvent); expect(component.widths()[0]).toBe(48);
    component.stopResize({pointerId:1,currentTarget:handle} as unknown as PointerEvent);
    component.resetWidths(); expect(component.widths()[0]).toBe(64);
    expect(component.tableWidth()).toBe(component.columns.reduce((sum,column)=>sum+column.width,0));
    fixture.destroy(); editor.dispose();
  });
  it('retains typed IDs and clears dependent subaccount/bank selections when editing the account',()=>{
    const {fixture,editor,element}=setup(true);
    const account=element.querySelector('select[aria-label="行1 勘定科目"]') as HTMLSelectElement;
    const sub=element.querySelector('select[aria-label="行1 補助科目"]') as HTMLSelectElement;
    expect(sub.textContent).toContain('SUB1'); expect(sub.textContent).not.toContain('SUB2');
    account.selectedIndex=[...account.options].findIndex(option=>option.textContent?.includes('2000'));
    account.dispatchEvent(new Event('change')); fixture.detectChanges();
    expect(editor.lines.at(0).controls.accountId.value).toBe(2);
    expect(editor.lines.at(0).controls.subAccountId.value).toBeNull();
    expect(editor.lines.at(0).controls.bankAccountId.value).toBeNull();
    expect(sub.textContent).toContain('SUB2'); expect(sub.textContent).not.toContain('SUB1');
    fixture.destroy(); editor.dispose();
  });
});
