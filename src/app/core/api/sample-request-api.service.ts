import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PageResponse } from '../../shared/models/page-response.model';
import {
  SampleRequest,
  SampleRequestListItem,
} from '../../features/sample-requests/models/sample-request.model';
import { SampleRequestCreateOptions, SampleRequestCreateRequest } from '../../features/sample-requests/models/sample-request-create.model';


@Injectable({ providedIn: 'root' })
export class SampleRequestApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/sample-requests';

  getList(page = 0, size = 20): Observable<PageResponse<SampleRequestListItem>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<SampleRequestListItem>>(
      this.baseUrl, { params },
    );
  }

  create(request: SampleRequestCreateRequest): Observable<SampleRequest> {
    return this.http.post<SampleRequest>(this.baseUrl, request);
  }

  // 新規の選択肢API。必要なBackend契約は同梱のJSONを参照。
  getCreateOptions(): Observable<SampleRequestCreateOptions> {
    return this.http.get<SampleRequestCreateOptions>(
      '/api/masters/sample-request-options',
    );
  }

  getById(id: number): Observable<SampleRequest> {
    return this.http.get<SampleRequest>(`${this.baseUrl}/${id}`);
  }
}



