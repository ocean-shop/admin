import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@core/constants/api.constant';
import { AiFeature } from '../../models/ai-feature.enum';
import { AiLogsService } from './ai-logs.service';

describe('AiLogsService', () => {
  let service: AiLogsService;
  let httpMock: HttpTestingController;
  const url = `${API_URL}/ai-usage/logs`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AiLogsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('requests the list with required params only', () => {
    service.getAiLogs({ page: 2, limit: 20, shopId: 'shop-1' }).subscribe();

    const req = httpMock.expectOne((request) => request.url === url);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('20');
    expect(req.request.params.get('shopId')).toBe('shop-1');
    expect(req.request.params.has('feature')).toBe(false);
    expect(req.request.params.has('sortOrder')).toBe(false);
    req.flush({ items: [], total: 0, page: 2, limit: 20, totalPages: 0 });
  });

  it('adds feature and sort order when given', () => {
    service
      .getAiLogs({
        page: 1,
        limit: 20,
        shopId: 'shop-1',
        feature: AiFeature.SmartSearch,
        sortOrder: 'asc',
      })
      .subscribe();

    const req = httpMock.expectOne((request) => request.url === url);
    expect(req.request.params.get('feature')).toBe(AiFeature.SmartSearch);
    expect(req.request.params.get('sortOrder')).toBe('asc');
    req.flush({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 });
  });
});
