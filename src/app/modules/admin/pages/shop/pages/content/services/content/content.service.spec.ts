import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@core/constants/api.constant';
import { ContentService } from './content.service';

describe('ContentService', () => {
  let service: ContentService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(ContentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('gets the page schemas', () => {
    let result: unknown;
    service.getSchemas().subscribe((response) => (result = response));

    const req = httpMock.expectOne(`${API_URL}/content/schemas`);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    req.flush([{ key: 'faq' }]);

    expect(result).toEqual([{ key: 'faq' }]);
  });

  it('gets the shop pages', () => {
    service.getPages('shop-1').subscribe();

    const req = httpMock.expectOne(`${API_URL}/content/pages/shop-1`);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    req.flush([]);
  });

  it('gets one page', () => {
    service.getPage('shop-1', 'home-hero').subscribe();

    const req = httpMock.expectOne(`${API_URL}/content/pages/shop-1/home-hero`);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    req.flush({});
  });

  it('puts the draft wrapped in `content`', () => {
    service.saveDraft('shop-1', 'faq', { title: 'FAQ' }).subscribe();

    const req = httpMock.expectOne(`${API_URL}/content/pages/shop-1/faq`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.body).toEqual({ content: { title: 'FAQ' } });
    req.flush({});
  });

  it('publishes the draft', () => {
    service.publish('shop-1', 'faq').subscribe();

    const req = httpMock.expectOne(`${API_URL}/content/pages/shop-1/faq/publish`);
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
    req.flush({});
  });

  it('deletes the draft', () => {
    service.discardDraft('shop-1', 'faq').subscribe();

    const req = httpMock.expectOne(`${API_URL}/content/pages/shop-1/faq/draft`);
    expect(req.request.method).toBe('DELETE');
    expect(req.request.withCredentials).toBe(true);
    req.flush({});
  });
});
