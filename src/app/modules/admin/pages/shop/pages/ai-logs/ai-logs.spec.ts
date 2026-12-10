import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { flushQueries } from '@testing/flush-async';
import { provideTestQueryClient } from '@testing/query-client-test.provider';
import { AiLogs } from './ai-logs';
import { AI_FEATURE_LABELS, AI_LOGS_TEXTS } from './constants/ai-logs.constants';
import { AiFeature } from './models/ai-feature.enum';
import { AiLogListQueryParams, AiLogListResponse } from './models/ai-log.model';
import { AiLogsService } from './services/ai-logs/ai-logs.service';

const buildResponse = (query: AiLogListQueryParams, total = 25): AiLogListResponse => ({
  items: total
    ? [
        {
          id: 'log-1',
          feature: AiFeature.ReviewModeration,
          model: 'claude-haiku-5-5',
          inputTokens: 100,
          outputTokens: 20,
          cacheReadTokens: 0,
          cacheCreationTokens: 0,
          createdAt: '2026-12-01T10:00:00.000Z',
        },
      ]
    : [],
  total,
  page: query.page,
  limit: query.limit,
  totalPages: Math.ceil(total / query.limit),
});

describe('AiLogs', () => {
  let fixture: ComponentFixture<AiLogs>;
  let component: AiLogs;
  let element: HTMLElement;
  let mockService: { getAiLogs: ReturnType<typeof vi.fn> };

  const calls = (): AiLogListQueryParams[] =>
    mockService.getAiLogs.mock.calls.map(([query]) => query as AiLogListQueryParams);

  const setup = async (shopId: string | null = 'shop-1') => {
    const params = shopId ? { shopId } : {};

    await TestBed.configureTestingModule({
      imports: [AiLogs],
      providers: [
        provideZonelessChangeDetection(),
        ...provideTestQueryClient(),
        { provide: AiLogsService, useValue: mockService },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(params) },
            paramMap: new BehaviorSubject(convertToParamMap(params)).asObservable(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AiLogs);
    component = fixture.componentInstance;
    await flushQueries(fixture);
    element = fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    mockService = {
      getAiLogs: vi.fn((query: AiLogListQueryParams) => of(buildResponse(query))),
    };
  });

  describe('with shop id', () => {
    beforeEach(async () => {
      await setup();
    });

    it('renders title, table rows and pagination', () => {
      expect(element.querySelector('nav[aria-label="Breadcrumb"]')).toBeTruthy();
      expect(element.textContent).toContain(AI_LOGS_TEXTS.PAGE_TITLE);
      expect(element.textContent).toContain(AI_FEATURE_LABELS[AiFeature.ReviewModeration]);
      expect(element.textContent).toContain('claude-haiku-5-5');
      expect(element.textContent).toContain('120');
      expect(element.querySelector('app-pagination')).toBeTruthy();
      expect(element.textContent).not.toContain(AI_LOGS_TEXTS.SHOP_ID_REQUIRED_MESSAGE);
    });

    it('requests the first page with default filters', () => {
      expect(calls()[0]).toEqual({ page: 1, limit: 20, shopId: 'shop-1', sortOrder: 'desc' });
    });

    it('applies draft filters only on apply and resets the page', async () => {
      (component as any).onPageChange(2);
      await flushQueries(fixture);
      expect(calls().at(-1)?.page).toBe(2);

      const callCount = calls().length;
      (component as any).onFeatureSelected({ label: '', value: AiFeature.Assistant });
      (component as any).onSortSelected({ label: '', value: 'asc' });
      await flushQueries(fixture);
      expect(calls()).toHaveLength(callCount);

      (component as any).onApplyFilters();
      await flushQueries(fixture);
      expect(calls().at(-1)).toEqual({
        page: 1,
        limit: 20,
        shopId: 'shop-1',
        feature: AiFeature.Assistant,
        sortOrder: 'asc',
      });
    });

    it('ignores unknown dropdown values', () => {
      (component as any).onFeatureSelected({ label: '', value: 'bad' });
      (component as any).onSortSelected({ label: '', value: 'up' });

      expect((component as any).draftFilters()).toEqual({ feature: 'all', sortOrder: 'desc' });
    });

    it('does not refetch when applying unchanged filters', async () => {
      const callCount = calls().length;

      (component as any).onApplyFilters();
      await flushQueries(fixture);

      expect(calls()).toHaveLength(callCount);
    });

    it('resets draft and applied filters', async () => {
      (component as any).onFeatureSelected({ label: '', value: AiFeature.SmartSearch });
      (component as any).onApplyFilters();
      await flushQueries(fixture);
      expect(calls().at(-1)?.feature).toBe(AiFeature.SmartSearch);

      (component as any).onResetFilters();
      await flushQueries(fixture);

      expect((component as any).draftFilters()).toEqual({ feature: 'all', sortOrder: 'desc' });
      expect(calls().at(-1)).toEqual({ page: 1, limit: 20, shopId: 'shop-1', sortOrder: 'desc' });
    });

    it('ignores page changes out of range or to the current page', async () => {
      const callCount = calls().length;

      (component as any).onPageChange(1);
      (component as any).onPageChange(0);
      (component as any).onPageChange(99);
      await flushQueries(fixture);

      expect(calls()).toHaveLength(callCount);
      expect((component as any).currentPage()).toBe(1);
    });
  });

  it('shows the empty state without pagination', async () => {
    mockService.getAiLogs.mockImplementation((query: AiLogListQueryParams) =>
      of(buildResponse(query, 0)),
    );
    await setup();

    expect(element.textContent).toContain(AI_LOGS_TEXTS.EMPTY_STATE);
    expect(element.querySelector('app-pagination')).toBeNull();
  });

  it('shows an error message when loading fails', async () => {
    mockService.getAiLogs.mockReturnValue(throwError(() => new Error('fail')));
    await setup();

    expect(element.textContent).toContain(AI_LOGS_TEXTS.LOAD_ERROR_MESSAGE);
  });

  it('warns and does not request without a shop id', async () => {
    await setup(null);

    expect(element.textContent).toContain(AI_LOGS_TEXTS.SHOP_ID_REQUIRED_MESSAGE);
    expect(mockService.getAiLogs).not.toHaveBeenCalled();
  });
});
