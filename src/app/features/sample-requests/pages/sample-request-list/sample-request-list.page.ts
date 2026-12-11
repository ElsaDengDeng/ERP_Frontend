import { Component, inject, OnInit } from '@angular/core';
import { MetadataTableComponent } from '../../../../metadata/renderer/metadata-table.component';
import { SampleRequestListFacade } from '../../application/sample-request-list.facade';

@Component({
  selector: 'erp-sample-request-list',
  standalone: true,
  imports: [MetadataTableComponent],
  providers: [SampleRequestListFacade],
  templateUrl: './sample-request-list.page.html',
  styleUrl: './sample-request-list.page.scss',
})
export class SampleRequestListPage implements OnInit {
  protected readonly facade = inject(SampleRequestListFacade);

  ngOnInit(): void {
    this.facade.load();
  }
}

