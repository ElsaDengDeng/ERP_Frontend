import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ProjectDetailResponse } from "../../features/projects/models/project-detail.model";

@Injectable({
    providedIn: 'root',
})
export class ProjectDetailApiService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = '/api/projects';

    getDetail(projectId: number): Observable<ProjectDetailResponse> {
        return this.http.get<ProjectDetailResponse>(`${this.baseUrl}/${projectId}/detail`);
    }
}