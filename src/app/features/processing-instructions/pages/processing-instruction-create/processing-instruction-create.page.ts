import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { ProcessingInstructionCreateFacade } from '../../application/processing-instruction-create.facade';

@Component({
  selector: 'app-processing-instruction-create',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule],
  providers: [ProcessingInstructionCreateFacade],
  templateUrl: './processing-instruction-create.page.html',
  styleUrl: './processing-instruction-create.page.scss',
})
export class ProcessingInstructionCreatePage {
  protected readonly facade = inject(ProcessingInstructionCreateFacade);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.route.paramMap.pipe(
      map(params => Number(params.get('purchaseOrderId'))),
      distinctUntilChanged(),
      switchMap(id => {
        if (!Number.isSafeInteger(id) || id <= 0) {
          this.facade.invalidateRoute();
          return of(undefined);
        }
        return this.facade.load(id);
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe();
  }
}
