import { Component, inject, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { JournalLinesTableComponent } from '../../components/journal-lines-table/journal-lines-table.component';
import { JournalJpyPipe } from '../../adapters/journal-money';
import { JournalCreateFacade } from '../../application/journal-create.facade';

@Component({
  selector:'app-journal-create',imports:[RouterLink,ReactiveFormsModule,JournalLinesTableComponent,JournalJpyPipe],providers:[JournalCreateFacade],
  templateUrl:'./journal-create.page.html',styleUrl:'./journal-create.page.scss',
})
export class JournalCreatePage implements OnInit {
  protected readonly facade=inject(JournalCreateFacade);
  protected readonly removeIndex=new FormControl<number|null>(null);
  ngOnInit(): void {this.facade.load().subscribe();}
  protected reloadOptions(): void {
    if(!this.facade.blocked()) this.facade.load().subscribe();
  }
  protected removeLine(): void {
    const index=this.removeIndex.value;
    if(index!==null&&this.facade.canSave()){this.facade.editor.remove(index);this.removeIndex.setValue(null);}
  }
  canLeave(): boolean {
    if(this.facade.saving()) return false;
    return !this.facade.form.dirty||window.confirm('入力中の内容を破棄して移動しますか？');
  }
}
