import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@core/constants/api.constant';
import { AiLogListQueryParams, AiLogListResponse } from '../../models/ai-log.model';

@Injectable({
  providedIn: 'root',
})
export class AiLogsService {
  private readonly http = inject(HttpClient);

  getAiLogs(query: AiLogListQueryParams): Observable<AiLogListResponse> {
    return this.http.get<AiLogListResponse>(`${API_URL}/ai-usage/logs`, {
      withCredentials: true,
      params: {
        page: query.page,
        limit: query.limit,
        shopId: query.shopId,
        ...(query.feature ? { feature: query.feature } : {}),
        ...(query.sortOrder ? { sortOrder: query.sortOrder } : {}),
      },
    });
  }
}
