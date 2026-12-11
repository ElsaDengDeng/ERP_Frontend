import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, defer, distinctUntilChanged, exhaustMap, filter, finalize, forkJoin, map,
  Observable, of, Subject, switchMap, take, takeUntil, takeWhile, timer } from 'rxjs';
import { JournalApiService } from '../../../../core/api/journal-api.service';
import { MetadataService } from '../../../../metadata/services/metadata.service';
import { LayoutTreeBuilderService } from '../../../../metadata/services/layout-tree-builder.service';
import { LayoutNode } from '../../../../metadata/layout-tree/layout-node.model';
import { FieldDefinition } from '../../../../metadata/models/field-definition.model';
import { WorkflowService } from '../../../../workflow/services/workflow.service';
import { WorkflowState } from '../../../../workflow/models/workflow-state.model';
import { WorkflowAction } from '../../../../workflow/models/workflow-action.model';
import { JournalAction, JournalEvent, JournalOptions, JournalView } from '../models/journal.model';
import { fieldsForJournal, journalDisplay, optionsForJournal, rowOptions } from '../adapters/journal-layout.adapter';
import { positiveId } from '../adapters/journal-json';
import { JournalEditorForm, localDate } from './journal-editor.form';
import { journalError, uncertainMutation } from './journal-errors';
import { JournalPostingRecovery, PostingRecovery } from './journal-posting-recovery';

const actionPaths = {SUBMIT:'submit',APPROVE:'approve',REJECT:'reject',WITHDRAW:'withdraw'} as const;
export function workflowActions(workflow: WorkflowState | null,journal: JournalView | null,blocked: boolean): WorkflowState | null {
  if(!workflow) return null;
  const allowed=(code: string): boolean => {
    if(blocked||!journal||journal.status!=='DRAFT'||journal.sourceType!=='MANUAL'||workflow.status!=='RUNNING') return false;
    if(code==='SUBMIT') return ['NOT_SUBMITTED','REJECTED'].includes(journal.approvalStatus);
    return ['APPROVE','REJECT','WITHDRAW'].includes(code)&&journal.approvalStatus==='SUBMITTED';
  };
  return {...workflow,availableActions:workflow.availableActions.filter(action=>allowed(action.code))};
}
export function assertJournal(journal: JournalView,id?: number): void {
  positiveId(journal.id); positiveId(journal.financialRevision);
  if((id!==undefined&&journal.id!==id)||!Array.isArray(journal.lines)||journal.currencyCode!=='JPY'||
    !['DRAFT','POSTED'].includes(journal.status)||!['MANUAL','AUTO'].includes(journal.sourceType)||
    !['NOT_SUBMITTED','SUBMITTED','APPROVED','REJECTED'].includes(journal.approvalStatus)||
    !/^[0-9a-f]{16}$/i.test(journal.version)) throw new Error('仕訳の応答形式または版が一致しません。');
}

@Injectable()
export class JournalDetailFacade {
  private readonly api=inject(JournalApiService);
  private readonly metadata=inject(MetadataService);
  private readonly builder=inject(LayoutTreeBuilderService);
  private readonly workflows=inject(WorkflowService);
  private readonly recoveryStore=inject(JournalPostingRecovery);
  private readonly router=inject(Router);
  private readonly destroyRef=inject(DestroyRef);
  private readonly changed=new Subject<void>();
  private readonly stopPoll=new Subject<void>();
  readonly editor=new JournalEditorForm();
  readonly form=this.editor.form;
  private readonly tick=toSignal(this.form.events.pipe(map(()=>this.form.getRawValue())));
  readonly document=signal<JournalView|null>(null);
  readonly workflow=signal<WorkflowState|null>(null);
  readonly workflowError=signal<string|null>(null);
  readonly optionsError=signal<string|null>(null);
  readonly options=signal<JournalOptions|null>(null);
  readonly optionsDate=signal<string|null>(null);
  readonly loading=signal(false); readonly busy=signal(false); readonly polling=signal(false);
  readonly editMode=signal(false); readonly requiresReload=signal(false);
  readonly error=signal<string|null>(null); readonly message=signal<string|null>(null);
  readonly postingEvent=signal<JournalEvent|null>(null);
  readonly recovery=signal<PostingRecovery|null>(null);
  readonly issues=signal<readonly {code:string;message:string}[]>([]);
  readonly reason=new FormControl('',{nonNullable:true,validators:[Validators.maxLength(500)]});
  readonly reversalForm=new FormGroup({
    fiscalPeriodId:new FormControl<number|null>(null,{validators:[Validators.required,Validators.min(1)]}),
    postingDate:new FormControl(localDate(),{nonNullable:true,validators:[Validators.required]}),
    reason:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.maxLength(500)]}),
  });
  private readonly detailTree=signal<LayoutNode|null>(null);
  private readonly editTree=signal<LayoutNode|null>(null);
  private readonly detailDefinitions=signal<readonly FieldDefinition[]>([]);
  private readonly editDefinitions=signal<readonly FieldDefinition[]>([]);
  readonly layout=computed(()=>this.editMode()?this.editTree():this.detailTree());
  readonly fields=computed(()=>fieldsForJournal(this.editMode()?this.editDefinitions():this.detailDefinitions(),this.editMode()));
  readonly context=computed(()=>{this.tick(); const j=this.document();return j?
    this.editMode()?this.editor.context(j,this.options()):journalDisplay(j,this.options()):null;});
  readonly selectOptions=computed(()=>optionsForJournal(this.options()));
  readonly rowSelectOptions=computed(()=>{this.tick();return rowOptions(this.options(),this.form.getRawValue().lines);});
  readonly periodOptions=computed(()=>this.options()?.fiscalPeriods.filter(o=>o.selectable)??[]);
  readonly dirty=computed(()=>{this.tick();return this.editMode()&&this.form.dirty;});
  readonly pending=computed(()=>['PENDING','PROCESSING'].includes(this.postingEvent()?.status??'')||
    (!!this.recovery()&&!this.recovery()?.eventId));
  readonly commandReady=computed(()=>!!this.document()&&!!this.workflow()&&!this.loading()&&!this.busy()&&
    !this.requiresReload()&&!this.dirty()&&!this.editMode());
  readonly visibleWorkflow=computed(()=>workflowActions(this.workflow(),this.document(),!this.commandReady()||this.pending()));
  readonly canEdit=computed(()=>{
    const j=this.document();this.tick();
    return this.hasOperation('edit')&&!!j&&j.status==='DRAFT'&&j.sourceType==='MANUAL'&&j.originalJournalId===null&&j.approvalStatus!=='SUBMITTED'&&
      !!this.workflow()&&!!this.options()&&this.optionsDate()===this.form.controls.documentDate.value&&
      !this.loading()&&!this.busy()&&!this.requiresReload()&&!this.pending();
  });
  readonly canPost=computed(()=>{
    const j=this.document(), event=this.postingEvent();
    return this.hasOperation('post')&&this.workflow()?.currentNode==='APPROVED'&&this.commandReady()&&!!j&&j.status==='DRAFT'&&j.sourceType==='MANUAL'&&
      j.approvalStatus==='APPROVED'&&j.approvedRevision===j.financialRevision&&
      !event;
  });
  readonly canReverse=computed(()=>{
    const j=this.document(); return this.hasOperation('reverse')&&this.hasOperation('create')&&this.commandReady()&&!!this.options()&&!!j&&j.status==='POSTED'&&j.sourceType==='MANUAL'&&j.originalJournalId===null;
  });
  readonly canUpdateReversal=computed(()=>{
    const j=this.document(); return this.hasOperation('reverse')&&this.commandReady()&&!!this.options()&&!!j&&j.status==='DRAFT'&&
      j.originalJournalId!==null&&j.approvalStatus!=='SUBMITTED'&&!this.pending();
  });
  readonly canRetry=computed(()=>this.hasOperation('post')&&this.commandReady()&&this.postingEvent()?.status==='FAILED'&&
    this.document()?.approvalStatus==='APPROVED'&&this.postingEvent()?.eventVersion===this.document()?.financialRevision);
  private hasOperation(action: string): boolean { return this.workflow()?.allowedOperations?.includes(action)??false; }
  constructor() {
    this.destroyRef.onDestroy(()=>this.editor.dispose());
    this.form.controls.documentDate.valueChanges.pipe(distinctUntilChanged(),
      filter(date=>/^\d{4}-\d{2}-\d{2}$/.test(date)),
      switchMap(date=>{
        this.optionsDate.set(null);
        return this.api.options(date).pipe(map(options=>({date,options})),catchError(error=>{
          this.optionsError.set(journalError(error,'選択肢を取得できません。'));return of(null);
        }),takeUntil(this.changed));
      }),takeUntilDestroyed(this.destroyRef)
    ).subscribe(result=>{if(result&&result.date===this.form.controls.documentDate.value){this.options.set(result.options);this.optionsDate.set(result.date);this.optionsError.set(null);}});
  }
  load(id: number,preserveMessage=false,expectedPosted=false): Observable<void> {
    return defer(()=>{
      positiveId(id);this.changed.next();this.stopPoll.next();
      this.loading.set(true);this.busy.set(false);this.editMode.set(false);this.document.set(null);
      this.workflow.set(null);this.workflowError.set(null);this.optionsError.set(null);this.error.set(null);
      this.postingEvent.set(null);this.recovery.set(null);this.issues.set([]);
      if(!preserveMessage) this.message.set(null);
      return this.api.find(id).pipe(switchMap(journal=>{
        assertJournal(journal,id);
        if(expectedPosted&&journal.status!=='POSTED') throw new Error('転記イベントと仕訳の状態を確認してください。');
        return forkJoin({
          journal:of(journal),
          detail:this.metadata.getLayout('ACCOUNTING_JOURNAL_DETAIL'),
          edit:this.metadata.getLayout('ACCOUNTING_JOURNAL_EDIT'),
          workflow:this.workflows.getRuntime('JOURNAL',id).pipe(catchError(error=>{
            this.workflowError.set(journalError(error,'Workflowを取得できません。参照のみ可能です。'));return of(null);
          })),
          options:this.api.options(journal.documentDate).pipe(catchError(error=>{
            this.optionsError.set(journalError(error,'選択肢を取得できません。編集はできません。'));return of(null);
          })),
        });
      }),map(result=>{
        this.detailTree.set(this.builder.build(result.detail.nodes));this.editTree.set(this.builder.build(result.edit.nodes));
        this.detailDefinitions.set(result.detail.fields);this.editDefinitions.set(result.edit.fields);
        this.editor.load(result.journal);this.document.set(result.journal);this.workflow.set(result.workflow);
        this.options.set(result.options);this.optionsDate.set(result.options?result.journal.documentDate:null);
        this.loading.set(false);this.requiresReload.set(false);
        if(result.journal.status==='POSTED') this.recoveryStore.clear(id,result.journal.financialRevision);
        const recovery=this.recoveryStore.read(id,result.journal.financialRevision);this.recovery.set(recovery);
        if(recovery?.eventId) this.poll(recovery.eventId,id,result.journal.financialRevision);
      }),catchError(error=>{
        this.loading.set(false);this.requiresReload.set(true);
        this.error.set(journalError(error,'仕訳または画面定義を取得できません。'));return of(undefined);
      }),takeUntil(this.changed),takeUntilDestroyed(this.destroyRef));
    });
  }
  invalidateRoute(): void {
    this.changed.next();this.stopPoll.next();this.document.set(null);this.workflow.set(null);
    this.loading.set(false);this.busy.set(false);this.error.set('仕訳IDが不正です。');
  }
  edit(): void { const j=this.document();if(this.canEdit()&&j){this.editor.load(j);this.editMode.set(true);this.error.set(null);} }
  cancelEdit(): void {const j=this.document();if(j){this.editor.load(j);this.editMode.set(false);}}
  addLine(): void {if(this.editMode()&&this.canEdit()) this.editor.add();}
  removeLine(index: number): void {if(this.editMode()&&this.canEdit()) this.editor.remove(index);}
  private action(journal: JournalView,required=false): JournalAction {
    const reason=this.reason.value.trim();
    if(reason.length>500||(required&&!reason)) throw new Error('500文字以内の操作理由を入力してください。');
    return {expectedVersion:journal.version,reason:reason||null,traceId:crypto.randomUUID()};
  }
  private fail(error: unknown): void {
    this.busy.set(false);this.requiresReload.set(uncertainMutation(error));
    this.error.set(journalError(error,'処理結果を確認できません。再読み込みして確認してください。'));
  }
  private reload(id: number,message: string,expectedPosted=false): void {
    this.busy.set(false);this.message.set(expectedPosted?'転記結果を照合しています。':message);
    this.load(id,true,expectedPosted).subscribe(()=>{
      if(expectedPosted&&this.document()?.status==='POSTED') this.message.set(message);
    });
  }
  private runView(source: Observable<JournalView>,journalId: number,message: string): void {
    this.busy.set(true);this.error.set(null);
    source.pipe(takeUntil(this.changed),takeUntilDestroyed(this.destroyRef)).subscribe({
      next:view=>{
        try {assertJournal(view,journalId);this.reload(journalId,message);} catch(error){this.fail(error);}
      },error:error=>this.fail(error),
    });
  }
  save(): void {
    const j=this.document();if(!j||!this.editMode()||!this.canEdit()) return;
    try {this.runView(this.api.update(j.id,this.editor.draft(),this.action(j,true)),j.id,'下書きを保存しました。');}
    catch(error){this.error.set(journalError(error,'入力を確認してください。'));}
  }
  executeWorkflowAction(action: WorkflowAction): void {
    const j=this.document(), workflow=this.workflow(), visible=this.visibleWorkflow();
    if(!j||!workflow||!visible?.availableActions.some(a=>a.code===action.code)) return;
    const operation=actionPaths[action.code as keyof typeof actionPaths];
    if(!operation) return;
    let body: JournalAction;
    try {body=this.action(j,['REJECT','WITHDRAW'].includes(action.code));}
    catch(error){this.error.set(journalError(error,'理由を確認してください。'));return;}
    // Runtimeは確認に使い、実行はJournal APIに一本化する。Workflowの汎用POSTは呼ばない。
    const request=this.workflows.getRuntime('JOURNAL',j.id).pipe(switchMap(fresh=>{
      if(fresh.instanceId!==workflow.instanceId||!workflowActions(fresh,j,false)?.availableActions.some(a=>a.code===action.code))
        throw new Error('工程が変更されています。再読み込みしてください。');
      return this.api.action(j.id,operation,body);
    }));
    this.runView(request,j.id,'操作を受け付けました。');
  }
  simulate(): void {
    const j=this.document();if(!j||!this.commandReady()) return;
    this.busy.set(true);this.error.set(null);
    this.api.simulate(j.id,this.action(j)).pipe(takeUntil(this.changed),takeUntilDestroyed(this.destroyRef)).subscribe({
      next:result=>{this.busy.set(false);this.issues.set(result.issues);this.message.set(result.issues.length?'入力条件を確認してください。':'保存済みの仕訳は検証に成功しました。');},
      error:error=>{this.busy.set(false);this.error.set(journalError(error,'検証できません。'));},
    });
  }
  requestPosting(): void {
    const j=this.document();if(!j||!this.canPost()) return;
    const recovery=this.recoveryStore.request(j.id,j.financialRevision);this.recovery.set(recovery);
    this.busy.set(true);this.error.set(null);
    this.api.requestPosting(j.id,j.version,recovery.requestKey).pipe(takeUntil(this.changed),takeUntilDestroyed(this.destroyRef)).subscribe({
      next:event=>this.acceptEvent(event,j),
      error:error=>this.fail(error),
    });
  }
  private acceptEvent(event: JournalEvent,j: JournalView): void {
    try {
      this.validateEvent(event,j.id,j.financialRevision);
      const recovery={requestKey:event.requestKey,eventId:event.id};
      this.recoveryStore.write(j.id,j.financialRevision,recovery);this.recovery.set(recovery);
      this.busy.set(false);this.message.set('転記要求を受け付けました。結果を確認しています。');
      this.postingEvent.set(event);this.poll(event.id,j.id,j.financialRevision);
    } catch(error){this.fail(error);}
  }
  private validateEvent(event: JournalEvent,journalId: number,revision: number): void {
    positiveId(event.id);
    if(event.journalId!==journalId||event.eventVersion!==revision||
      !['PENDING','PROCESSING','SUCCEEDED','FAILED'].includes(event.status)) throw new Error('転記イベントが対象仕訳と一致しません。');
  }
  poll(eventId?: number,journalId?: number,revision?: number): void {
    const j=this.document();if(!j) return;
    const id=eventId??this.postingEvent()?.id;
    if(!id) return;
    const targetId=journalId??j.id,targetRevision=revision??j.financialRevision;
    this.stopPoll.next();this.polling.set(true);
    timer(0,2000).pipe(exhaustMap(()=>this.api.event(id)),take(60),
      takeWhile(event=>['PENDING','PROCESSING'].includes(event.status),true),
      takeUntil(this.stopPoll),takeUntil(this.changed),takeUntilDestroyed(this.destroyRef),
      finalize(()=>this.polling.set(false))
    ).subscribe({
      next:event=>{
        try {
          this.validateEvent(event,targetId,targetRevision);this.postingEvent.set(event);
          if(event.status==='SUCCEEDED') {
            this.recoveryStore.clear(targetId,targetRevision);this.recovery.set(null);
            this.reload(targetId,'転記が完了しました。',true);
          } else if(event.status==='FAILED') {
            this.error.set(event.error??'転記に失敗しました。原因を確認してください。');
            this.message.set(null);
          }
        } catch(error){this.stopPoll.next();this.requiresReload.set(true);this.error.set(journalError(error,'結果を確認してください。'));}
      },
      error:error=>this.error.set(journalError(error,'転記結果を取得できません。結果確認を再実行してください。')),
      complete:()=>{if(['PENDING','PROCESSING'].includes(this.postingEvent()?.status??''))
        this.message.set('処理が継続しています。結果確認を再実行してください。');},
    });
  }
  retryEvent(): void {
    const j=this.document(),event=this.postingEvent();if(!j||!event||!this.canRetry()) return;
    try {
      const body=this.action(j,true);this.busy.set(true);this.error.set(null);
      this.api.retryEvent(event.id,body).pipe(takeUntil(this.changed),takeUntilDestroyed(this.destroyRef))
        .subscribe({next:result=>this.acceptEvent(result,j),error:error=>this.fail(error)});
    } catch(error){this.error.set(journalError(error,'理由を入力してください。'));}
  }
  reverseOrReschedule(): void {
    const j=this.document();if(!j||(!this.canReverse()&&!this.canUpdateReversal())) return;
    this.reversalForm.markAllAsTouched();if(this.reversalForm.invalid) return;
    const value=this.reversalForm.getRawValue();
    const body={expectedVersion:j.version,fiscalPeriodId:positiveId(value.fiscalPeriodId),
      postingDate:value.postingDate,reason:value.reason.trim(),traceId:crypto.randomUUID()};
    if(!body.reason) {this.error.set('逆仕訳の理由が必要です。');return;}
    const creating=j.originalJournalId===null;
    this.busy.set(true);this.error.set(null);
    const request=creating?this.api.reverse(j.id,body):this.api.updateReversal(j.id,body);
    request.pipe(takeUntil(this.changed),takeUntilDestroyed(this.destroyRef)).subscribe({
      next:result=>{
        try {
          assertJournal(result);
          if(creating&&result.originalJournalId!==j.id) throw new Error('逆仕訳の関連が一致しません。');
          this.busy.set(false);
          if(creating) void this.router.navigate(['/accounting/journals',result.id]);
          else this.reload(j.id,'逆仕訳の日付を更新しました。再承認が必要です。');
        } catch(error){this.fail(error);}
      },error:error=>this.fail(error),
    });
  }
  openReversal(): void {
    const j=this.document();if(!j||this.busy()) return;
    this.busy.set(true);
    this.api.reversal(j.id).pipe(takeUntil(this.changed),takeUntilDestroyed(this.destroyRef)).subscribe({
      next:result=>{this.busy.set(false);void this.router.navigate(['/accounting/journals',result.id]);},
      error:error=>{this.busy.set(false);this.error.set(journalError(error,'対応する逆仕訳はありません。'));},
    });
  }
}
