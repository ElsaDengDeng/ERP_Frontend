import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { LayoutMetadataResponse } from '../models/layout-metadata-response.model';

@Injectable({ providedIn: 'root' })
export class MetadataService {
  private readonly http = inject(HttpClient);

  getLayout(layoutKey: string): Observable<LayoutMetadataResponse> {
    return this.http.get<LayoutMetadataResponse>(
      `/api/metadata/layouts/${encodeURIComponent(layoutKey)}`,
    );
  }
}
