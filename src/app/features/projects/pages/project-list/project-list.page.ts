import { Component, inject, OnInit } from '@angular/core';
import { MetadataTableComponent } from '../../../../metadata/renderer/metadata-table.component';
import { ProjectListFacade } from '../../application/project-list.facade';

@Component({
  selector: 'app-project-list',
  imports: [MetadataTableComponent],
  providers: [ProjectListFacade],
  templateUrl: './project-list.page.html',
  styleUrl: './project-list.page.scss',
})
export class ProjectListPage implements OnInit {
  protected readonly facade = inject(ProjectListFacade);

  ngOnInit(): void {
    this.facade.load();
  }
}
