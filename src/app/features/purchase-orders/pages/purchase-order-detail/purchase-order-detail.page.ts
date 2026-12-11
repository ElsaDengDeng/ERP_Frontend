import { Component, inject, OnInit } from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { LayoutRendererComponent } from "../../../../metadata/renderer/layout-renderer/layout-renderer.component";
import { WorkflowActionBarComponent } from "../../../../metadata/renderer/workflow-action-bar/workflow-action-bar.component";
import { PurchaseOrderDetailFacade } from "../../application/purchase-order-detail.facade";

@Component({
  selector: 'erp-purchase-order-detail',
  imports: [
    RouterLink,
    LayoutRendererComponent,
    WorkflowActionBarComponent,
  ],
  providers: [
    PurchaseOrderDetailFacade,
  ],
  templateUrl: './purchase-order-detail.page.html',
  styleUrl: './purchase-order-detail.page.scss',
})
export class PurchaseOrderDetailPage implements OnInit {
    private readonly route = inject(ActivatedRoute);
    protected readonly facade = inject(PurchaseOrderDetailFacade);

    ngOnInit(): void {
        const purchaseOrderId = Number(this.route.snapshot.paramMap.get('purchaseOrderId'));
        this.facade.load(purchaseOrderId);
    }
}
