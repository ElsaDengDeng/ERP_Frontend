import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PageResponse } from '../../shared/models/page-response.model';
import { PurchaseOrderListResponse } from '../../features/purchase-orders/models/api/purchase-order-list-response.model';
import { PurchaseOrderDetailResponse } from '../../features/purchase-orders/models/api/purchase-order-detail-response.model';



@Injectable({
  providedIn: 'root'
})
export class PurchaseOrderApiService {

  private readonly http = inject(HttpClient);

  private readonly baseUrl =
    '/api/purchase-orders';

  getList(
    page: number,
    size: number
  ): Observable<PageResponse<PurchaseOrderListResponse>> {

    const params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sort', 'orderDate,desc');

    return this.http.get<
      PageResponse<PurchaseOrderListResponse>
    >(
      this.baseUrl,
      { params }
    );
  }

  getById(
    purchaseOrderId: number
  ): Observable<PurchaseOrderDetailResponse> {
    return this.http.get<PurchaseOrderDetailResponse>(
      `${this.baseUrl}/${purchaseOrderId}`
    );
  }
}
