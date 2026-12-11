import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { map, forkJoin, of, catchError, Observable, defer, Subject, takeUntil, distinctUntilChanged, switchMap, filter } from 'rxjs';
import { JournalApiService } from '../../../../core/api/journal-api.service';
import { MetadataService } from '../../../../metadata/services/metadata.service';
import { LayoutTreeBuilderService } from '../../../../metadata/services/layout-tree-builder.service';
import { LayoutNode } from '../../../../metadata/layout-tree/layout-node.model';
import { FieldDefinition } from '../../../../metadata/models/field-definition.model';
import { JournalOptions } from '../models/journal.model';
import { fieldsForJournal, optionsForJournal, rowOptions } from '../adapters/journal-layout.adapter';
import { positiveId } from '../adapters/journal-json';
import { JournalEditorForm } from './journal-editor.form';
import { journalError, uncertainMutation } from './journal-errors';

@Injectable()
export class JournalCreateFacade {
  private readonly api=inject(JournalApiService);
  private readonly metadata=inject(MetadataService);
  private readonly builder=inject(LayoutTreeBuilderService);
  private readonly router=inject(Router);
  private readonly destroyRef=inject(DestroyRef);
  private readonly changed=new Subject<void>();
  readonly editor=new JournalEditorForm();
  readonly form=this.editor.form;
  private readonly tick=toSignal(this.form.events.pipe(map(()=>this.form.getRawValue())));
  readonly layout=signal<LayoutNode|null>(null);
  readonly fields=signal<ReadonlyMap<string,FieldDefinition>>(new Map());
  readonly options=signal<JournalOptions|null>(null);
  readonly loading=signal(false); readonly saving=signal(false); readonly requiresReload=signal(false);
  readonly error=signal<string|null>(null); readonly createdId=signal<number|null>(null);
  readonly optionsDate=signal<string|null>(null);
  readonly context=computed(()=>{this.tick();return this.editor.context(null,this.options());});
  readonly selectOptions=computed(()=>optionsForJournal(this.options()));
  readonly rowSelectOptions=computed(()=>{this.tick();return rowOptions(this.options(),this.form.getRawValue().lines);});
  readonly canSave=computed(()=>{this.tick();return !!this.layout()&&!!this.options()&&
    this.optionsDate()===this.form.controls.documentDate.value&&!this.loading()&&!this.saving()&&!this.requiresReload()&&!this.createdId();});
  constructor() {
    this.destroyRef.onDestroy(()=>this.editor.dispose());
    this.form.controls.documentDate.valueChanges.pipe(
      distinctUntilChanged(),filter(date=>/^\d{4}-\d{2}-\d{2}$/.test(date)),
      switchMap(date=>{this.optionsDate.set(null);return this.api.options(date).pipe(
        map(options=>({date,options})),catchError(error=>{this.error.set(journalError(error,'選択肢を取得できません。'));return of(null);}),takeUntil(this.changed)
      );}),takeUntilDestroyed(this.destroyRef)
    ).subscribe(result=>{if(result&&result.date===this.form.controls.documentDate.value){this.options.set(result.options);this.optionsDate.set(result.date);}});
  }
  load(): Observable<void> {
    return defer(()=>{
      this.changed.next();this.loading.set(true);this.error.set(null);this.optionsDate.set(null);
      return forkJoin({
        metadata:this.metadata.getLayout('ACCOUNTING_JOURNAL_EDIT'),
        options:this.api.options(this.form.controls.documentDate.value),
      }).pipe(map(result=>{
        this.layout.set(this.builder.build(result.metadata.nodes));
        this.fields.set(fieldsForJournal(result.metadata.fields,true));
        this.options.set(result.options);this.optionsDate.set(this.form.controls.documentDate.value);
        this.loading.set(false);
      }),catchError(error=>{this.loading.set(false);this.error.set(journalError(error,'画面定義・選択肢を取得できません。'));return of(undefined);}),
        takeUntil(this.changed),takeUntilDestroyed(this.destroyRef));
    });
  }
  save(): void {
    if(!this.canSave()) return;
    let draft;
    try {draft=this.editor.draft();} catch(error){this.error.set(journalError(error,'入力を確認してください。'));return;}
    this.saving.set(true);this.error.set(null);
    this.api.create(draft).pipe(takeUntil(this.changed),takeUntilDestroyed(this.destroyRef)).subscribe({
      next:response=>{
        this.saving.set(false);this.createdId.set(positiveId(response.id));this.form.markAsPristine();
        void this.router.navigate(['/accounting/journals',response.id]);
      },
      error:error=>{
        this.saving.set(false);this.requiresReload.set(uncertainMutation(error));
        this.error.set(journalError(error,'保存結果を確認できません。仕訳一覧で番号を確認してください。'));
      },
    });
  }
}
