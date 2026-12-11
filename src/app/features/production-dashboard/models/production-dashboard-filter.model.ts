export type ProductionDashboardStatus = | 'ALL' | 'NOT_STARTED' | 'IN_PROGRESS' | 'DELAYED' | 'COMPLETED';

export interface ProductionDashboardFilter {
    readonly from: string;
    readonly to: string;
    readonly projectId: number | null;
    readonly factoryId: number | null;
    readonly status: ProductionDashboardStatus;
    readonly keyword: string;
}

export function createInitialDashboardFilter(
    today = new Date()
): ProductionDashboardFilter  {
   
    const from = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
    );

    const to = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    return {
        from: formatLocalDate(from),
        to: formatLocalDate(to),
        projectId: null,
        factoryId: null,
        status: 'ALL',
        keyword: '',
    };

}

function formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}
