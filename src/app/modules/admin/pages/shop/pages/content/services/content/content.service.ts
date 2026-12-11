import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@core/constants/api.constant';
import { ContentDocument } from '../../models/content-document.model';
import { ContentPage } from '../../models/content-page.model';
import { ContentPageSummary } from '../../models/content-page-summary.model';
import { ContentSavePayload } from '../../models/content-save-payload.model';
import { ContentSchema } from '../../models/content-schema.model';

@Injectable({
  providedIn: 'root',
})
export class ContentService {
  private readonly http = inject(HttpClient);

  getSchemas(): Observable<ContentSchema[]> {
    return this.http.get<ContentSchema[]>(`${API_URL}/content/schemas`, {
      withCredentials: true,
    });
  }

  getPages(shopId: string): Observable<ContentPageSummary[]> {
    return this.http.get<ContentPageSummary[]>(`${API_URL}/content/pages/${shopId}`, {
      withCredentials: true,
    });
  }

  getPage(shopId: string, pageKey: string): Observable<ContentPage> {
    return this.http.get<ContentPage>(this.pageUrl(shopId, pageKey), { withCredentials: true });
  }

  saveDraft(shopId: string, pageKey: string, content: ContentDocument): Observable<ContentPage> {
    const payload: ContentSavePayload = { content };

    return this.http.put<ContentPage>(this.pageUrl(shopId, pageKey), payload, {
      withCredentials: true,
    });
  }

  publish(shopId: string, pageKey: string): Observable<ContentPage> {
    return this.http.post<ContentPage>(
      `${this.pageUrl(shopId, pageKey)}/publish`,
      {},
      { withCredentials: true },
    );
  }

  discardDraft(shopId: string, pageKey: string): Observable<ContentPage> {
    return this.http.delete<ContentPage>(`${this.pageUrl(shopId, pageKey)}/draft`, {
      withCredentials: true,
    });
  }

  private pageUrl(shopId: string, pageKey: string): string {
    return `${API_URL}/content/pages/${shopId}/${encodeURIComponent(pageKey)}`;
  }
}
