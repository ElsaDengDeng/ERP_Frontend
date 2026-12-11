export interface QuantitySummary {
  readonly unitCode: string;
  readonly quantity: number;
}

export interface ProductionProgress {
  readonly purchaseOrderId: number;
  readonly purchaseOrderNo: string;
  readonly projectId: number;
  readonly projectNo: string;
  readonly projectName: string;
  readonly factoryNames: readonly string[];
  readonly unitCode: string;
  readonly orderedQuantity: number;
  readonly instructedQuantity: number;
  readonly goodQuantity: number;
  readonly defectQuantity: number;
  readonly scheduledQuantity: number;
  readonly remainingQuantity: number;
  readonly progressRate: number;
  readonly requestedDeliveryDate: string | null;
  readonly risk: 'NORMAL' | 'WARNING' | 'DELAYED';
}

export interface ProductionProgressView extends Omit<ProductionProgress, 'risk'> {
  readonly factoryDisplayName: string;
  readonly risk: string;
}

export interface ProductionDashboardResponse {
  readonly generatedAt: string;
  readonly period: {
    readonly from: string;
    readonly to: string;
  };
  readonly filterOptions: {
    readonly projects: readonly DashboardOption[];
    readonly factories: readonly DashboardOption[];
  };
  readonly summary: {
    readonly activeProjectCount: number;
    readonly delayedOrderCount: number;
    readonly uninstructedQuantities: readonly QuantitySummary[];
    readonly todayGoodQuantities: readonly QuantitySummary[];
  };
  readonly alerts: readonly DashboardAlert[];
  readonly progress: readonly ProductionProgress[];
}

export interface DashboardOption {
  readonly value: number;
  readonly label: string;
}

export interface DashboardAlert {
  readonly type: string;
  readonly severity: 'INFO' | 'WARNING' | 'ERROR';
  readonly purchaseOrderId: number | null;
  readonly purchaseOrderNo: string;
  readonly message: string;
}
