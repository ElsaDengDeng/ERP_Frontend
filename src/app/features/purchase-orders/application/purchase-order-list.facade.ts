import { Injectable, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';

import { PurchaseOrderApiService } from '../../../core/api/purchase-order-api.service';
import { LayoutNode } from '../../../metadata/layout-tree/layout-node.model';
import { FieldDefinition } from '../../../metadata/models/field-definition.model';
import { LayoutTreeBuilderService } from '../../../metadata/services/layout-tree-builder.service';
import { MetadataService } from '../../../metadata/services/metadata.service';
import { PurchaseOrderListAdapter } from '../adapters/purchase-order-list.adapter';
import { PurchaseOrderListItem } from '../models/business/purchase-order-list-item.model';
import { Router } from '@angular/router';

interface PurchaseOrderListState {
  readonly loading: boolean;
  readonly error?: string;
  readonly orders: readonly PurchaseOrderListItem[];
  readonly fields: readonly FieldDefinition[];
  readonly layoutTree?: LayoutNode;
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly first: boolean;
  readonly last: boolean;
}

const INITIAL_STATE: PurchaseOrderListState = {
  loading: false,
  orders: [],
  fields: [],
  layoutTree: undefined,
  page: 0,
  size: 20,
  totalElements: 0,
  totalPages: 0,
  first: true,
  last: true,
};

@Injectable()
export class PurchaseOrderListFacade {
  private readonly router = inject(Router);
  private readonly api = inject(PurchaseOrderApiService);
  private readonly metadataService = inject(MetadataService);
  private readonly treeBuilder = inject(LayoutTreeBuilderService);
  private readonly adapter = inject(PurchaseOrderListAdapter);

  readonly state = signal<PurchaseOrderListState>(INITIAL_STATE);

  load(page = 0): void {
    const current = this.state();
    this.state.set({ ...current, loading: true, error: undefined });

    forkJoin({
      orders: this.api.getList(page, current.size),
      metadata: this.metadataService.getLayout('PURCHASE_ORDER_LIST'),
    }).subscribe({
      next: ({ orders, metadata }) => {
        this.state.set({
          loading: false,
          orders: orders.content.map((item) => this.adapter.fromResponse(item)),
          fields: metadata.fields,
          layoutTree: this.treeBuilder.build(metadata.nodes),
          page: orders.number,
          size: orders.size,
          totalElements: orders.totalElements,
          totalPages: orders.totalPages,
          first: orders.first,
          last: orders.last,
        });
      },
      error: () => {
        this.state.set({
          ...this.state(),
          loading: false,
          error: '製品発注書を取得できませんでした。時間をおいて再度お試しください。',
        });
      },
    });
  }

  previousPage(): void {
    if (!this.state().first) {
      this.load(this.state().page - 1);
    }
  }

  nextPage(): void {
    if (!this.state().last) {
      this.load(this.state().page + 1);
    }
  }

  openOrderAt(rowIndex: number): void {
    const purchaseOrder = this.state().orders[rowIndex];

    if (!purchaseOrder) {
      this.state.update((state) => ({
        ...state,
        error: '選択された製品発注データが存在しません。',
      }));
      return;
    }
    
    void this.router.navigate([
      '/orders-detail',
      purchaseOrder.purchaseOrderId,
    ]);
  }
}
