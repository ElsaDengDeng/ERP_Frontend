import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, forkJoin, map, of, Subject, switchMap } from 'rxjs';

import { SampleRequestApiService } from '../../../core/api/sample-request-api.service';
import { LayoutNode } from '../../../metadata/layout-tree/layout-node.model';
import { FieldDefinition } from '../../../metadata/models/field-definition.model';
import { LayoutTreeBuilderService } from '../../../metadata/services/layout-tree-builder.service';
import { MetadataService } from '../../../metadata/services/metadata.service';
import { SampleRequestListItem } from '../models/sample-request.model';

interface SampleRequestListState {
  readonly loading: boolean;
  readonly error?: string;
  readonly rows: readonly SampleRequestListItem[];
  readonly fields: readonly FieldDefinition[];
  readonly layoutTree?: LayoutNode;
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly first: boolean;
  readonly last: boolean;
}

@Injectable()
export class SampleRequestListFacade {
  private readonly api = inject(SampleRequestApiService);
  private readonly metadata = inject(MetadataService);
  private readonly treeBuilder = inject(LayoutTreeBuilderService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly requestedPage = new Subject<number>();

  readonly state = signal<SampleRequestListState>({
    loading: false,
    rows: [],
    fields: [],
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
    first: true,
    last: true,
  });

  constructor() {
    this.requestedPage.pipe(
      switchMap(page => {
        this.state.update(state => ({ ...state, loading: true, error: undefined }));

        return forkJoin({
          response: this.api.getList(page, this.state().size),
          metadata: this.metadata.getLayout('SAMPLE_REQUEST_LIST'),
        }).pipe(
          map(({ response, metadata }): SampleRequestListState => ({
            loading: false,
            rows: response.content,
            fields: metadata.fields,
            layoutTree: this.treeBuilder.build(metadata.nodes),
            page: response.number,
            size: response.size,
            totalElements: response.totalElements,
            totalPages: response.totalPages,
            first: response.first,
            last: response.last,
          })),
          catchError((error: unknown) => of<SampleRequestListState>({
            ...this.state(),
            loading: false,
            error: error instanceof HttpErrorResponse
              && typeof error.error?.message === 'string'
              ? error.error.message
              : 'サンプル依頼書一覧を取得できませんでした。',
          })),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(state => this.state.set(state));
  }

  load(page = 0): void {
    if (Number.isSafeInteger(page) && page >= 0) {
      this.requestedPage.next(page);
    }
  }

  previousPage(): void {
    const state = this.state();
    if (!state.loading && !state.first) this.load(state.page - 1);
  }

  nextPage(): void {
    const state = this.state();
    if (!state.loading && !state.last) this.load(state.page + 1);
  }

  openAt(index: number): void {
    if (this.state().loading) return;
    const row = this.state().rows[index];
    if (row) void this.router.navigate(['/estimation-request', row.id]);
  }
}

