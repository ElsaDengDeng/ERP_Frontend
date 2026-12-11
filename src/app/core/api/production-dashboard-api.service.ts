import { HttpClient, HttpParams } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ProductionDashboardResponse } from "../../features/production-dashboard/models/production-dashboard.model";
import { ProductionDashboardFilter } from "../../features/production-dashboard/models/production-dashboard-filter.model";

@Injectable({ providedIn: 'root' })
export class ProductionDashboardApiService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = '/api/production-dashboard';

    getDashboard(
        filter: ProductionDashboardFilter
    ): Observable<ProductionDashboardResponse> {
        let params = new HttpParams().set('from', filter.from).set('to', filter.to);

        if (filter.projectId != null) {
            params = params.set('projectId', filter.projectId);
        }

        if (filter.factoryId != null) {
            params = params.set('factoryId', filter.factoryId);
        }

        if (filter.status != 'ALL') {
            params = params.set('status', filter.status);
        }

        const keyword = filter.keyword.trim();

        if (keyword != '') {
            params = params.set('keyword', keyword);
        }

        return this.http.get<ProductionDashboardResponse>(this.baseUrl, { params });
    }
    
}