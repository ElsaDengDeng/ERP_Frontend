import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { JournalDetailFacade } from './journal-detail.facade';
import { JournalCreateFacade } from './journal-create.facade';
import { JournalView } from '../models/journal.model';
import { AuthService } from '../../../../core/auth/auth.service';
import { MetadataService } from '../../../../metadata/services/metadata.service';
import { LayoutTreeBuilderService } from '../../../../metadata/services/layout-tree-builder.service';

describe('Journal screen submission, approval and posting', () => {
  let facade: JournalDetailFacade;
  let http: HttpTestingController;
  const grants = signal(new Set(['create','read','edit','submit','approve','reject','withdraw','post','reverse']));
  const base = '/api/accounting/journals';
  function view(id=1, approval: JournalView['approvalStatus']='NOT_SUBMITTED', posted=false, original: number|null=null): JournalView {
    return {id,journalNo:'FRONT_'+id,fiscalPeriodId:1,documentDate:'2026-12-11',postingDate:'2026-12-11',
      description:'一連処理',currencyCode:'JPY',sourceType:'MANUAL',status:posted?'POSTED':'DRAFT',
      approvalStatus:approval,financialRevision:3,approvedRevision:approval==='APPROVED'?3:null,
      version:approval==='APPROVED'?'0000000000000003':approval==='SUBMITTED'?'0000000000000002':'0000000000000001',
      submittedBy:approval==='NOT_SUBMITTED'?null:'MAKER',approvedBy:approval==='APPROVED'?'APPROVER':null,
      postedAt:posted?'2026-12-11T12:00:00+09:00':null,postedBy:posted?'APPROVER':null,
      originalJournalId:original,reversalReason:original?'逆仕訳':null,debitTotal:'100',creditTotal:'100',balanceDifference:'0',
      lines:[{id:1,lineNo:1,accountId:1,subAccountId:null,lineDescription:null,debitAmount:original?'0':'100',creditAmount:original?'100':'0',
        taxCodeId:null,taxRateSnapshot:null,customerId:null,supplierId:null,bankAccountId:null,dueDate:null},
        {id:2,lineNo:2,accountId:1,subAccountId:null,lineDescription:null,debitAmount:original?'100':'0',creditAmount:original?'0':'100',
        taxCodeId:null,taxRateSnapshot:null,customerId:null,supplierId:null,bankAccountId:null,dueDate:null}]};
  }
  function runtime(v: JournalView, codes?: string[], legacy=false) {
    return {workflowInstanceId:legacy?0:31,workflowCode:'JOURNAL_APPROVAL',workflowVersion:1,businessType:'JOURNAL',businessId:v.id,
      instanceStatus:v.status==='POSTED'?'COMPLETED':'RUNNING',currentNode:{nodeId:1,
        code:legacy?'LEGACY':v.status==='POSTED'?'POSTED':v.approvalStatus==='APPROVED'?'APPROVED':v.approvalStatus==='SUBMITTED'?'SUBMITTED':'DRAFT',
        name:'仕訳',terminal:v.status==='POSTED'},
      allowedOperations:[...grants()],
      availableTransitions:(codes??(v.status==='POSTED'||v.approvalStatus==='APPROVED'?[]:v.approvalStatus==='SUBMITTED'?['APPROVE','REJECT','WITHDRAW']:['SUBMIT']))
        .map((code,index)=>({transitionId:index+1,code,name:code}))};
  }
  function flushRuntime(v: JournalView,codes?: string[],legacy=false) {
    http.expectOne('/api/workflows/runtime?businessType=JOURNAL&businessId='+v.id).flush(runtime(v,codes,legacy));
  }
  function flushLoad(v: JournalView,codes?: string[],legacy=false) {
    http.expectOne(base+'/'+v.id).flush(JSON.stringify(v));
    flushRuntime(v,codes,legacy);
    http.expectOne(base+'/options?documentDate='+v.documentDate).flush(JSON.stringify({
      fiscalPeriods:[{id:1,code:'P1',name:'会計期間',selectable:true,accountId:null,rate:null}],
      accounts:[{id:1,code:'1000',name:'現金',selectable:true,accountId:null,rate:null}],
      subAccounts:[],taxCodes:[],customers:[],suppliers:[],bankAccounts:[],
    }));
  }
  beforeEach(() => {
    vi.useFakeTimers(); sessionStorage.clear();
    grants.set(new Set(['create','read','edit','submit','approve','reject','withdraw','post','reverse']));
    TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([]),
      JournalDetailFacade,JournalCreateFacade,
      {provide:AuthService,useValue:{has:(resource: string,action: string)=>resource==='journal'&&grants().has(action)}},
      {provide:MetadataService,useValue:{getLayout:()=>of({fields:[],nodes:[]})}},
      {provide:LayoutTreeBuilderService,useValue:{build:()=>({key:'root',children:[]})}},
    ]});
    facade=TestBed.inject(JournalDetailFacade); http=TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(Router),'navigate').mockResolvedValue(true);
  });
  afterEach(()=>{http.verify();TestBed.resetTestingModule();vi.useRealTimers();sessionStorage.clear();});
  function transition(before: JournalView,operation: 'submit'|'approve'|'reject'|'withdraw',after: JournalView) {
    facade.executeWorkflowAction({code:operation.toUpperCase(),label:operation});
    flushRuntime(before);
    const request=http.expectOne(base+'/'+before.id+'/'+operation);
    expect(request.request.body.expectedVersion).toBe(before.version);
    expect(request.request.method).toBe('POST'); request.flush(JSON.stringify(after)); flushLoad(after);
    expect(facade.document()?.approvalStatus).toBe(after.approvalStatus);
  }
  async function post(v: JournalView,eventId: number) {
    expect(facade.canPost()).toBe(true); facade.requestPosting(); facade.requestPosting();
    const request=http.expectOne(base+'/'+v.id+'/post');
    expect(request.request.body.expectedVersion).toBe(v.version);
    const event={id:eventId,journalId:v.id,eventVersion:3,status:'PENDING',attempts:0,error:null,requestKey:request.request.body.requestKey};
    request.flush(JSON.stringify(event)); await vi.advanceTimersByTimeAsync(0);
    http.expectOne(base+'/events/'+eventId).flush(JSON.stringify({...event,status:'SUCCEEDED',attempts:1}));
    flushLoad(view(v.id,'APPROVED',true,v.originalJournalId));
    expect(facade.document()?.status).toBe('POSTED'); expect(facade.polling()).toBe(false);
  }
  it('saves a draft with zero on the other side and navigates to the saved journal',()=>{
    const create=TestBed.inject(JournalCreateFacade); create.load().subscribe();
    http.expectOne(request=>request.url===base+'/options').flush(JSON.stringify({
      fiscalPeriods:[],accounts:[],subAccounts:[],taxCodes:[],customers:[],suppliers:[],bankAccounts:[]}));
    create.form.patchValue({journalNo:'FRONT_TEST',fiscalPeriodId:1,description:'登録検証'});
    create.editor.add(); create.editor.lines.at(0).patchValue({accountId:1,debitAmount:'100',creditAmount:'0'});
    create.editor.add(); create.editor.lines.at(1).patchValue({accountId:1,debitAmount:'0',creditAmount:'100'});
    create.save(); const request=http.expectOne(base);
    expect(request.request.body.lines[0].creditAmount).toBe('0');
    expect(request.request.body.lines[1].debitAmount).toBe('0'); request.flush(JSON.stringify(view()));
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/accounting/journals',1]);
  });
  it('submits, approves and posts a journal, then repeats the flow for a reversal',async()=>{
    facade.load(1).subscribe(); flushLoad(view());
    transition(view(),'submit',view(1,'SUBMITTED'));
    transition(view(1,'SUBMITTED'),'approve',view(1,'APPROVED'));
    await post(view(1,'APPROVED'),10);
    expect(facade.canReverse()).toBe(true);
    facade.reversalForm.patchValue({fiscalPeriodId:1,postingDate:'2026-12-11',reason:'逆仕訳検証'});
    facade.reverseOrReschedule(); const reverse=http.expectOne(base+'/1/reverse');
    expect(reverse.request.method).toBe('POST'); reverse.flush(JSON.stringify(view(2,'NOT_SUBMITTED',false,1)));
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/accounting/journals',2]);
    facade.load(2).subscribe(); flushLoad(view(2,'NOT_SUBMITTED',false,1));
    transition(view(2,'NOT_SUBMITTED',false,1),'submit',view(2,'SUBMITTED',false,1));
    transition(view(2,'SUBMITTED',false,1),'approve',view(2,'APPROVED',false,1));
    await post(view(2,'APPROVED',false,1),11);
    expect(facade.document()?.originalJournalId).toBe(1);
  });
  it('hides disallowed workflow actions and blocks posting without its permission',()=>{
    grants.set(new Set(['read'])); facade.load(1).subscribe(); flushLoad(view(1,'SUBMITTED'),[]);
    expect(facade.visibleWorkflow()?.availableActions).toEqual([]);
    facade.executeWorkflowAction({code:'APPROVE',label:'承認'});
    expect(facade.canEdit()).toBe(false);
    facade.load(1).subscribe(); flushLoad(view(1,'APPROVED'),[]);
    expect(facade.canPost()).toBe(false); facade.requestPosting();
  });
  it('does not post legacy approvals without a matching workflow',()=>{
    facade.load(1).subscribe(); flushLoad(view(1,'APPROVED'),[],true);
    expect(facade.canEdit()).toBe(true); expect(facade.canPost()).toBe(false);
  });
  it('requires reload after a version conflict and does not automatically resend',()=>{
    facade.load(1).subscribe(); flushLoad(view());
    facade.executeWorkflowAction({code:'SUBMIT',label:'申請'}); flushRuntime(view());
    http.expectOne(base+'/1/submit').flush('{"code":"STALE_VERSION","message":"再読み込みしてください。"}',
      {status:409,statusText:'Conflict'});
    expect(facade.requiresReload()).toBe(true); expect(facade.error()).toBe('再読み込みしてください。');
    expect(facade.visibleWorkflow()?.availableActions).toEqual([]);
  });
});
