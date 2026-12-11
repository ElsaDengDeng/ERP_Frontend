import { Component, DestroyRef, inject } from "@angular/core";
import { LayoutRendererComponent } from "../../../../metadata/renderer/layout-renderer/layout-renderer.component";
import { ReactiveFormsModule } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { PurchaseOrderCreateFacade } from "../../application/purchase-order-create.facade";
import { distinctUntilChanged, map, of, switchMap } from "rxjs";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

@Component({
    selector: 'app-purchase-order-create',
    standalone: true,
    imports: [RouterLink, ReactiveFormsModule, LayoutRendererComponent],
    providers: [PurchaseOrderCreateFacade],
    templateUrl: './purchase-order-create.page.html',
    styleUrl: './purchase-order-create.page.scss',
})
export class PurchaseOrderCreatePage {
    protected readonly facade = inject(PurchaseOrderCreateFacade);
    private readonly route = inject(ActivatedRoute);
    private readonly destoryRef = inject(DestroyRef);

    constructor() { 
        this.route.paramMap.pipe(
            map((params) => Number(params.get('sampleRequestId'))),
            distinctUntilChanged(),
            switchMap(id => {
                if (!Number.isSafeInteger(id) || id <= 0) {
                    this.facade.invalidateRoute();
                    return of(undefined);
                }
                return this.facade.load(id);
            }),
            takeUntilDestroyed(this.destoryRef)
        ).subscribe();
    }   
}