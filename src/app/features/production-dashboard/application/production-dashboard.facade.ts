import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';

import { ProductionDashboardApiService } from '../../../core/api/production-dashboard-api.service';
import { LayoutNode } from '../../../metadata/layout-tree/layout-node.model';
import { FieldDefinition } from '../../../metadata/models/field-definition.model';
import { LayoutTreeBuilderService } from '../../../metadata/services/layout-tree-builder.service';
import { MetadataService } from '../../../metadata/services/metadata.service';
import { ProductionDashboardFilter } from '../models/production-dashboard-filter.model';
import {
  DashboardOption,
  ProductionDashboardResponse,
  ProductionProgressView,
} from '../models/production-dashboard.model';

interface DashboardState {
  readonly loading: boolean;
  readonly error?: string;
  readonly dashboard?: ProductionDashboardResponse;
  readonly layoutTree?: LayoutNode;
  readonly fields: readonly FieldDefinition[];
  readonly progressRows: readonly ProductionProgressView[];
  readonly projectOptions: readonly DashboardOption[];
  readonly factoryOptions: readonly DashboardOption[];
}

@Injectable()
export class ProductionDashboardFacade {
  private readonly api = inject(ProductionDashboardApiService);
  private readonly router = inject(Router);
  private readonly metadataService = inject(MetadataService);
  private readonly treeBuilder = inject(LayoutTreeBuilderService);

  readonly state = signal<DashboardState>({
    loading: false,
    fields: [],
    progressRows: [],
    projectOptions: [],
    factoryOptions: [],
  });

  readonly summary = computed(() => this.state().dashboard?.summary);
  readonly alerts = computed(() => this.state().dashboard?.alerts ?? []);
  readonly progress = computed(() => this.state().dashboard?.progress ?? []);

  load(filter: ProductionDashboardFilter): void {
    this.state.update((state) => ({
      ...state,
      loading: true,
      error: undefined,
    }));

    forkJoin({
      dashboard: this.api.getDashboard(filter),
      metadata: this.metadataService
        .getLayout('PRODUCTION_DASHBOARD')
        .pipe(catchError(() => of(undefined))),
    }).subscribe({
      next: ({ dashboard, metadata }) => {
        const progressRows = dashboard.progress.map((row) => ({
          ...row,
          factoryDisplayName: row.factoryNames.length > 0 ? row.factoryNames.join(' / ') : '未設定',
          risk: this.riskLabel(row.risk),
        }));

        this.state.set({
          loading: false,
          dashboard,
          layoutTree: metadata ? this.treeBuilder.build(metadata.nodes) : undefined,
          fields: metadata?.fields ?? [],
          progressRows,
          projectOptions: dashboard.filterOptions.projects,
          factoryOptions: dashboard.filterOptions.factories,
        });
      },
      error: () => {
        this.state.update((state) => ({
          ...state,
          loading: false,
          error: '生産管理データを取得できませんでした。',
        }));
      },
    });
  }

  openOrder(purchaseOrderId: number): void {
    void this.router.navigate(['/orders-detail', purchaseOrderId]);
  }

  openOrderAt(rowIndex: number): void {
    const order = this.state().progressRows[rowIndex];
    if (order) {
      this.openOrder(order.purchaseOrderId);
    }
  }

  private riskLabel(risk: 'NORMAL' | 'WARNING' | 'DELAYED'): string {
    switch (risk) {
      case 'DELAYED':
        return '遅延';
      case 'WARNING':
        return '注意';
      default:
        return '正常';
    }
  }
}
