import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MetadataTableComponent } from '../../../../../metadata/renderer/metadata-table.component';
import { JournalListFacade } from '../../application/journal-list.facade';

@Component({
  selector:'app-journal-list',imports:[RouterLink,MetadataTableComponent],providers:[JournalListFacade],
  templateUrl:'./journal-list.page.html',styleUrl:'./journal-list.page.scss',
})
export class JournalListPage implements OnInit {
  protected readonly facade=inject(JournalListFacade);
  ngOnInit(): void {this.facade.load();}
}
