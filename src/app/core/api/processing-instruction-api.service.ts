import { inject, Injectable } from "@angular/core";
import { ProcessingInstructionDraftResponse } from "../../features/processing-instructions/models/api/processing-instruction-draft-response.model";
import { Observable } from "rxjs";
import { HttpClient, HttpParams } from "@angular/common/http";
import { PageResponse } from "../../shared/models/page-response.model";
import { ProcessingInstructionListResponse } from "../../features/processing-instructions/models/buisness/processing-instruction-list-response";
import { ProcessingInstructionDetailResponse } from "../../features/processing-instructions/models/buisness/processing-instruction-detail-response";

@Injectable({ providedIn: "root" })
export class ProcessingInstructionApiService {

    private readonly http = inject(HttpClient);

    private readonly baseUrl = "/api/processing-instructions";

    getList(
        page: number,
        size: number,
    ): Observable<PageResponse<ProcessingInstructionListResponse>> {

        const params = new HttpParams()
            .set("page", page).set("size", size)
            .set("sort", "instructionDate,desc");

        return this.http.get<PageResponse<ProcessingInstructionListResponse>>(this.baseUrl, { params });
    }

    getById(processingInstructionId: number): Observable<ProcessingInstructionDetailResponse> {
        return this.http.get<ProcessingInstructionDetailResponse>(`${this.baseUrl}/${processingInstructionId}`);
    }


    prepareDraft(purchaseOrderId: number): Observable<ProcessingInstructionDraftResponse> {
        const params = new HttpParams().set("purchaseOrderId", purchaseOrderId);


        return this.http.get<ProcessingInstructionDraftResponse>("/api/processing-instructions/draft", { params });
    }
}