import { Component, DestroyRef, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { DatePipe } from '@angular/common';
import { JournalLinesTableComponent } from '../../components/journal-lines-table/journal-lines-table.component';
import { JournalJpyPipe } from '../../adapters/journal-money';
import { WorkflowActionBarComponent } from '../../../../../metadata/renderer/workflow-action-bar/workflow-action-bar.component';
import { JournalDetailFacade } from '../../application/journal-detail.facade';
import { positiveId } from '../../adapters/journal-json';

@Component({
  selector: 'app-journal-detail', imports: [RouterLink, ReactiveFormsModule, DatePipe, JournalLinesTableComponent, JournalJpyPipe, WorkflowActionBarComponent],
  providers: [JournalDetailFacade], templateUrl: './journal-detail.page.html', styleUrl: './journal-detail.page.scss',
})
export class JournalDetailPage {
  protected readonly facade = inject(JournalDetailFacade);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly removeIndex = new FormControl<number | null>(null);
  constructor() {
    this.route.paramMap.pipe(map(params => params.get('journalId')), distinctUntilChanged(), switchMap(raw => {
      try { return this.facade.load(positiveId(raw)); }
      catch { this.facade.invalidateRoute(); return of(undefined); }
    }), takeUntilDestroyed(this.destroyRef)).subscribe();
  }
  protected removeLine(): void {
    const index = this.removeIndex.value; if (index !== null) { this.facade.removeLine(index); this.removeIndex.setValue(null); }
  }
  protected reload(): void {
    const journal = this.facade.document();
    if (this.facade.busy()) return;
    if (this.facade.dirty() && !window.confirm('入力中の変更を破棄して再読み込みしますか？')) return;
    let id: number;
    try { id = positiveId(journal?.id ?? this.route.snapshot.paramMap.get('journalId')); } catch { return; }
    this.facade.load(id).subscribe();
  }
  protected periodName(id: number): string {
    const period=this.facade.options()?.fiscalPeriods.find(period=>period.id===id);
    return period?period.code+' '+period.name:'#'+id;
  }
  canLeave(): boolean {
    if (this.facade.busy()) return false;
    return !this.facade.dirty() || window.confirm('入力中の変更を破棄して移動しますか？');
  }
}
