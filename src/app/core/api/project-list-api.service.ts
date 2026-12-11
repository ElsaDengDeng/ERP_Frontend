import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ProjectListPageResponse } from '../../features/projects/models/project-list.model';

@Injectable({ providedIn: 'root' })
export class ProjectListApiService {
  private readonly http = inject(HttpClient);

  getList(page = 0, size = 20): Observable<ProjectListPageResponse> {
    const params = new HttpParams().set('page', page).set('size', size).set('sort', 'id,desc');
    return this.http.get<ProjectListPageResponse>('/api/projects', { params });
  }
}
