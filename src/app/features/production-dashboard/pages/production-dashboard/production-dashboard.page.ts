import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import {
  createInitialDashboardFilter,
  ProductionDashboardStatus,
} from '../../models/production-dashboard-filter.model';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { MetadataTableComponent } from '../../../../metadata/renderer/metadata-table.component';
import { ProductionDashboardFacade } from '../../application/production-dashboard.facade';
import { Router } from '@angular/router';

interface DashboardFilterForm {
  from: FormControl<string>;
  to: FormControl<string>;
  projectId: FormControl<number | null>;
  factoryId: FormControl<number | null>;
  status: FormControl<ProductionDashboardStatus>;
  keyword: FormControl<string>;
}

@Component({
  selector: 'app-production-dashboard',
  imports: [DecimalPipe, ReactiveFormsModule, MetadataTableComponent],
  providers: [ProductionDashboardFacade],
  templateUrl: './production-dashboard.page.html',
  styleUrl: './production-dashboard.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductionDashboardPage implements OnInit {
  protected readonly facade = inject(ProductionDashboardFacade);

  protected readonly router = inject(Router);

  private readonly initialFilter = createInitialDashboardFilter();

  protected readonly filterForm = new FormGroup<DashboardFilterForm>({
    from: new FormControl(this.initialFilter.from, { nonNullable: true }),
    to: new FormControl(this.initialFilter.to, { nonNullable: true }),
    projectId: new FormControl<number | null>(this.initialFilter.projectId),
    factoryId: new FormControl<number | null>(this.initialFilter.factoryId),
    status: new FormControl<ProductionDashboardStatus>(this.initialFilter.status, {
      nonNullable: true,
    }),
    keyword: new FormControl(this.initialFilter.keyword, { nonNullable: true }),
  });

  protected readonly statusOptions: readonly {
    value: ProductionDashboardStatus;
    label: string;
  }[] = [
      { value: 'ALL', label: 'すべて' },
      { value: 'NOT_STARTED', label: '未着手' },
      { value: 'IN_PROGRESS', label: '進行中' },
      { value: 'DELAYED', label: '遅延' },
      { value: 'COMPLETED', label: '完了' },
    ];

  ngOnInit(): void {
    this.search();
  }

  protected search(): void {
    if (this.filterForm.invalid) {
      this.filterForm.markAllAsTouched();
      return;
    }

    const value = this.filterForm.getRawValue();

    if (value.from > value.to) {
      this.filterForm.controls.to.setErrors({
        period: true,
      });
      return;
    }

    this.facade.load({
      from: value.from,
      to: value.to,
      projectId: value.projectId,
      factoryId: value.factoryId,
      status: value.status,
      keyword: value.keyword.trim(),
    });
  }

  protected resetFilter(): void {
    const filter = createInitialDashboardFilter();

    this.filterForm.reset(filter);
    this.facade.load(filter);
  }

  protected reload(): void {
    this.search();
  }

  protected openOrderAt(rowIndex: number): void {
    this.facade.openOrderAt(rowIndex);
  }

  protected quantityText(
    quantities: readonly {
      unitCode: string;
      quantity: number;
    }[],
  ): string {
    if (quantities.length === 0) {
      return '0';
    }

    return quantities
      .map((item) => `${item.quantity.toLocaleString()} ${item.unitCode}`)
      .join(' / ');
  }

  protected riskLabel(risk: 'NORMAL' | 'WARNING' | 'DELAYED'): string {
    switch (risk) {
      case 'DELAYED':
        return '遅延';
      case 'WARNING':
        return '注意';
      default:
        return '正常';
    }
  }

  openProject(projectId: number): void {
    void this.router.navigate(['/projects', projectId]);
  }
}
