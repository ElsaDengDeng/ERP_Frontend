import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { forkJoin, Subject, takeUntil } from 'rxjs';
import { JournalApiService } from '../../../../core/api/journal-api.service';
import { MetadataService } from '../../../../metadata/services/metadata.service';
import { LayoutTreeBuilderService } from '../../../../metadata/services/layout-tree-builder.service';
import { LayoutNode } from '../../../../metadata/layout-tree/layout-node.model';
import { FieldDefinition } from '../../../../metadata/models/field-definition.model';
import { JournalSummary } from '../models/journal.model';
import { journalError } from './journal-errors';
import { formatJpy } from '../adapters/journal-money';

@Injectable()
export class JournalListFacade {
  private readonly api=inject(JournalApiService);
  private readonly metadata=inject(MetadataService);
  private readonly builder=inject(LayoutTreeBuilderService);
  private readonly router=inject(Router);
  private readonly destroyRef=inject(DestroyRef);
  private readonly changed=new Subject<void>();
  readonly state=signal({loading:false,error:null as string|null,rows:[] as JournalSummary[],fields:[] as readonly FieldDefinition[],
    layout:null as LayoutNode|null,page:0,size:20,totalPages:0,totalElements:0});
  readonly displayRows=computed(()=>this.state().rows.map(row=>({...row,
    debitTotal:formatJpy(row.debitTotal),creditTotal:formatJpy(row.creditTotal),
  })));
  load(page=0): void {
    this.changed.next();this.state.update(s=>({...s,loading:true,error:null}));
    forkJoin({page:this.api.list(page,this.state().size),metadata:this.metadata.getLayout('ACCOUNTING_JOURNAL_LIST')})
      .pipe(takeUntil(this.changed),takeUntilDestroyed(this.destroyRef)).subscribe({
        next:result=>this.state.set({loading:false,error:null,rows:result.page.content,
          fields:result.metadata.fields,layout:this.builder.build(result.metadata.nodes),page:result.page.number,
          size:result.page.size,totalPages:result.page.totalPages,totalElements:result.page.totalElements}),
        error:error=>this.state.update(s=>({...s,loading:false,error:journalError(error,'一覧を取得できません。')})),
      });
  }
  open(index: number): void {
    const row=this.state().rows[index];
    if(row) void this.router.navigate(['/accounting/journals',row.id]);
  }
}
