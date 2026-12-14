import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { JournalCreatePage } from './journal-create.page';
import { JournalCreateFacade } from '../../application/journal-create.facade';
import { JournalLinesTableComponent } from '../../components/journal-lines-table/journal-lines-table.component';

const base='/api/accounting/journals';
const options={
  fiscalPeriods:[{id:1,code:'2026',name:'会計期間',selectable:true,accountId:null,rate:null}],
  accounts:[{id:1,code:'1000',name:'現金',selectable:true,accountId:null,rate:null}],
  subAccounts:[],taxCodes:[],customers:[],suppliers:[],bankAccounts:[],
};
describe('New journal with the dedicated detail table',()=>{
  let http: HttpTestingController;
  beforeEach(()=>{
    TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([])]});
    http=TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(Router),'navigate').mockResolvedValue(true);
  });
  afterEach(()=>{http.verify();TestBed.resetTestingModule();});
  function setup(ready=true){
    const fixture=TestBed.createComponent(JournalCreatePage); fixture.detectChanges();
    const request=http.expectOne(req=>req.url===base+'/options');
    if(ready){request.flush(JSON.stringify(options));fixture.detectChanges();}
    const facade=fixture.debugElement.injector.get(JournalCreateFacade);
    return {fixture,facade,request,element:fixture.nativeElement as HTMLElement};
  }
  function input(element: HTMLElement,selector: string,value: string){
    const field=element.querySelector(selector) as HTMLInputElement;
    field.value=value; field.dispatchEvent(new Event('input')); return field;
  }
  function header(element: HTMLElement){
    input(element,'[formControlName="journalNo"]','CREATE_FORMAT_TEST');
    input(element,'[formControlName="description"]','入力・保存検証');
    const select=element.querySelector('[formControlName="fiscalPeriodId"]') as HTMLSelectElement;
    select.selectedIndex=1;select.dispatchEvent(new Event('change'));
  }
  it('uses the same component without requiring a saved journal or metadata API',()=>{
    const {fixture,element}=setup();
    const table=fixture.debugElement.query(By.directive(JournalLinesTableComponent)).componentInstance as JournalLinesTableComponent;
    expect(table.journal()).toBeNull();expect(table.editing()).toBe(true);
    expect(element.querySelector('app-layout-renderer')).toBeNull();
    expect(element.querySelector('app-journal-lines-table')).not.toBeNull();
    expect(element.querySelector('tfoot')?.textContent).toContain('0.00');
  });
  it('creates rows, resizes columns, formats input/totals and sends plain exact amounts to the API',()=>{
    const {fixture,element,facade}=setup();header(element);
    const add=[...element.querySelectorAll('button')].find(button=>button.textContent?.trim()==='明細を追加')!;
    add.click();add.click();fixture.detectChanges();
    const accounts=[...element.querySelectorAll('select[aria-label$="勘定科目"]')] as HTMLSelectElement[];
    for(const account of accounts){account.selectedIndex=1;account.dispatchEvent(new Event('change'));}
    const debit=input(element,'input[aria-label="行1 借方金額（JPY）"]','52,800.00');
    debit.dispatchEvent(new Event('blur'));
    const credit=input(element,'input[aria-label="行2 貸方金額（JPY）"]','52,800.00');
    credit.dispatchEvent(new Event('blur'));fixture.detectChanges();
    expect(debit.value).toBe('52,800.00');expect(credit.value).toBe('52,800.00');
    expect(element.querySelector('tfoot')?.textContent?.match(/52,800\.00/g)?.length).toBe(2);
    expect([...element.querySelectorAll('.journal-totals strong')].map(node=>node.textContent?.trim())).toEqual(['52,800.00','52,800.00','0.00']);
    const handle=element.querySelector('.column-resizer')!;
    handle.dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}));fixture.detectChanges();
    expect((element.querySelector('col') as HTMLElement).style.width).toBe('48px');
    element.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    const request=http.expectOne(base);expect(request.request.method).toBe('POST');
    expect(request.request.body.lines.map((line:{debitAmount:string;creditAmount:string})=>[line.debitAmount,line.creditAmount]))
      .toEqual([['52800','0'],['0','52800']]);
    expect(request.request.body.lines[0].accountId).toBe(1);
    expect(facade.saving()).toBe(true);request.flush('{"id":42}');
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/accounting/journals',42]);
  });
  it('retains all 17 digits when the formatted amount is entered and saved',()=>{
    const {fixture,element,facade}=setup();header(element);facade.editor.add();fixture.detectChanges();
    const account=element.querySelector('select[aria-label$="勘定科目"]') as HTMLSelectElement;
    account.selectedIndex=1;account.dispatchEvent(new Event('change'));
    const debit=input(element,'input[aria-label="行1 借方金額（JPY）"]','99,999,999,999,999,999.00');
    debit.dispatchEvent(new Event('blur'));fixture.detectChanges();
    expect(debit.value).toBe('99,999,999,999,999,999.00');
    expect(element.querySelector('.journal-totals strong')?.textContent?.trim()).toBe(debit.value);
    facade.save();const request=http.expectOne(base);
    expect(request.request.body.lines[0].debitAmount).toBe('99999999999999999');request.flush('{"id":43}');
  });
  it('keeps the date editable while invalid or awaiting fresh date-dependent options',()=>{
    const {fixture,element,facade}=setup();
    input(element,'[formControlName="documentDate"]','');fixture.detectChanges();
    expect(facade.canSave()).toBe(false);
    expect((element.querySelector('fieldset') as HTMLFieldSetElement).disabled).toBe(false);
    input(element,'[formControlName="documentDate"]','2026-12-12');fixture.detectChanges();
    expect(facade.canSave()).toBe(false);
    http.expectOne(base+'/options?documentDate=2026-12-12').flush(JSON.stringify(options));fixture.detectChanges();
    expect(facade.optionsCurrent()).toBe(true);expect(facade.canSave()).toBe(true);
  });
  it('can retry the options request after an initial failure',()=>{
    const {fixture,element,request,facade}=setup(false);
    request.flush('{"message":"取得失敗"}',{status:500,statusText:'Error'});fixture.detectChanges();
    expect(facade.blocked()).toBe(false);expect(facade.canSave()).toBe(false);
    [...element.querySelectorAll('button')].find(button=>button.textContent?.trim()==='選択肢を再取得')!.click();
    http.expectOne(req=>req.url===base+'/options').flush(JSON.stringify(options));fixture.detectChanges();
    expect(facade.error()).toBeNull();expect(facade.canSave()).toBe(true);
  });
  it('does not save fractional yen or duplicate row numbers',()=>{
    const {fixture,element,facade}=setup();header(element);
    facade.editor.add();facade.editor.lines.at(0).patchValue({accountId:1,debitAmount:'52800.50'});
    fixture.detectChanges();facade.save();
    expect(facade.error()).toBeTruthy();http.expectNone(base);
    facade.editor.lines.at(0).patchValue({debitAmount:'52800'});facade.editor.add();
    facade.editor.lines.at(1).patchValue({lineNo:1,accountId:1,creditAmount:'52800'});
    facade.save();expect(facade.form.invalid).toBe(true);http.expectNone(base);
  });
});
