import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { flushQueries } from '@testing/flush-async';
import { provideTestQueryClient } from '@testing/query-client-test.provider';
import { Content } from './content';
import { CONTENT_STATUS_BADGES, CONTENT_TEXTS } from './constants/content.constants';
import { ContentPageSummary } from './models/content-page-summary.model';
import { ContentService } from './services/content/content.service';

const PAGES: ContentPageSummary[] = [
  {
    key: 'site',
    label: 'Загальна інформація',
    status: 'default',
    publishedAt: null,
    updatedAt: null,
  },
  {
    key: 'faq',
    label: 'Часті запитання',
    group: 'site',
    status: 'published',
    publishedAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    key: 'email-otp-code',
    label: 'Лист: код підтвердження',
    group: 'email',
    status: 'default',
    publishedAt: null,
    updatedAt: null,
  },
];

describe('Content', () => {
  let fixture: ComponentFixture<Content>;
  let element: HTMLElement;
  let mockService: { getPages: ReturnType<typeof vi.fn> };

  const setup = async (shopId: string | null = 'shop-1') => {
    const params = shopId ? { shopId } : {};

    await TestBed.configureTestingModule({
      imports: [Content],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        ...provideTestQueryClient(),
        { provide: ContentService, useValue: mockService },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(params) },
            paramMap: new BehaviorSubject(convertToParamMap(params)).asObservable(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Content);
    element = fixture.nativeElement as HTMLElement;
    await flushQueries(fixture);
  };

  beforeEach(() => {
    mockService = { getPages: vi.fn(() => of(PAGES)) };
  });

  it('warns and skips loading without a shop id', async () => {
    await setup(null);

    expect(element.textContent).toContain(CONTENT_TEXTS.SHOP_ID_REQUIRED_MESSAGE);
    expect(mockService.getPages).not.toHaveBeenCalled();
  });

  it('shows the error message when loading fails', async () => {
    mockService.getPages.mockReturnValue(throwError(() => new Error('fail')));
    await setup();

    expect(element.textContent).toContain(CONTENT_TEXTS.LOAD_ERROR_MESSAGE);
    expect(element.querySelector('.content-page')).toBeNull();
  });

  it('lists the pages with status and a link to the editor', async () => {
    await setup();

    const links = Array.from(element.querySelectorAll<HTMLAnchorElement>('a.content-page'));

    expect(mockService.getPages).toHaveBeenCalledWith('shop-1');
    expect(links).toHaveLength(3);
    expect(links[0].getAttribute('href')).toBe('/admin/shop/shop-1/content/site');
    expect(links[0].textContent).toContain(CONTENT_TEXTS.META_DEFAULT);
    expect(links[0].textContent).toContain(CONTENT_STATUS_BADGES.default.label);
    expect(links[1].textContent).toContain('Часті запитання');
    expect(links[1].textContent).toContain(CONTENT_STATUS_BADGES.published.label);
  });

  it('lists emails in their own section after the site pages', async () => {
    await setup();

    const sections = Array.from(element.querySelectorAll('app-section-card'));

    expect(sections).toHaveLength(2);
    expect(sections[0].textContent).toContain(CONTENT_TEXTS.SITE_PAGES_TITLE);
    expect(sections[0].querySelectorAll('a.content-page')).toHaveLength(2);
    expect(sections[1].textContent).toContain(CONTENT_TEXTS.EMAIL_PAGES_TITLE);
    expect(sections[1].querySelector('a.content-page')?.getAttribute('href')).toBe(
      '/admin/shop/shop-1/content/email-otp-code',
    );
  });
});
