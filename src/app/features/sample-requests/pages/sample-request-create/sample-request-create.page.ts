import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { SampleRequestCreateFacade } from '../../application/sample-request-create.facade';

@Component({
  selector: 'erp-sample-request-create',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule],
  providers: [SampleRequestCreateFacade],
  templateUrl: './sample-request-create.page.html',
  styleUrl: './sample-request-create.page.scss',
})
export class SampleRequestCreatePage {
  protected readonly facade = inject(SampleRequestCreateFacade);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.route.paramMap.pipe(
      map(params => Number(params.get('projectId'))),
      distinctUntilChanged(),
      switchMap(projectId => {
        if (!Number.isSafeInteger(projectId) || projectId <= 0) {
          this.facade.invalidateRoute();
          return of(undefined);
        }
        return this.facade.load(projectId);
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe();
  }
}

