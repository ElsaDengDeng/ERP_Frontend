import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { distinctUntilChanged, map, merge, of, Subject, switchMap } from 'rxjs';

import { LayoutRendererComponent } from '../../../../metadata/renderer/layout-renderer/layout-renderer.component';
import { SampleRequestDetailFacade } from '../../application/sample-request-detail.facade';

@Component({
  selector: 'erp-sample-request-detail',
  standalone: true,
  imports: [RouterLink, LayoutRendererComponent],
  providers: [SampleRequestDetailFacade],
  templateUrl: './sample-request-detail.page.html',
  styleUrl: './sample-request-detail.page.scss',
})
export class SampleRequestDetailPage {
  protected readonly facade = inject(SampleRequestDetailFacade);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reloadRequested = new Subject<void>();

  constructor() {
    this.route.paramMap.pipe(
      map(params => Number(params.get('sampleRequestId'))),
      distinctUntilChanged(),
      switchMap(id => {
        if (!Number.isSafeInteger(id) || id <= 0) {
          this.facade.invalidateRoute();
          return of(undefined);
        }
        return merge(of(id), this.reloadRequested.pipe(map(() => id))).pipe(
          switchMap(currentId => this.facade.load(currentId)),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe();
  }

  protected reload(): void {
    if (this.facade.loading()) return;
    this.reloadRequested.next();
  }
}

