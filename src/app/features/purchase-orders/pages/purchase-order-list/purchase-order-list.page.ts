import { Component, OnInit, inject } from '@angular/core';
import { MetadataTableComponent } from '../../../../metadata/renderer/metadata-table.component';
import { PurchaseOrderListFacade } from '../../application/purchase-order-list.facade';

@Component({
  selector: 'app-purchase-order-list-page',
  imports: [MetadataTableComponent],
  providers: [PurchaseOrderListFacade],
  templateUrl: './purchase-order-list.page.html',
  styleUrl: './purchase-order-list.page.scss',
})
export class PurchaseOrderListPage implements OnInit {
  protected readonly facade = inject(PurchaseOrderListFacade);

  ngOnInit(): void {
    this.facade.load();
  }

}

