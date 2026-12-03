import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { ToasterService } from '@core/services/toaster/toaster.service';
import { flushQueries } from '@testing/flush-async';
import { provideTestQueryClient } from '@testing/query-client-test.provider';
import { COUPONS_TEXTS } from './constants/coupons.constants';
import { Coupons } from './coupons';
import { CouponModalModeEnum } from './models/coupon-modal-mode.type';
import { Coupon, CouponListQueryParams, CouponListResponse } from './models/coupon.model';
import { CouponsService } from './services/coupons/coupons.service';

const COUNTS: Record<string, number> = { all: 25, true: 20, false: 5 };

const buildResponse = (query: CouponListQueryParams): CouponListResponse => ({
  items:
    query.limit === 1
      ? []
      : [
          { id: 'c-1', code: 'WINTER15', type: 'percentage', value: '15.00', usedCount: 0 },
          { id: 'c-2', code: 'USED10', type: 'fixed', value: '10.00', usedCount: 3 },
        ],
  total: query.limit === 1 ? COUNTS[String(query.isActive ?? 'all')] : 25,
  page: query.page,
  limit: query.limit,
  totalPages: query.limit === 1 ? 1 : 2,
});

describe('Coupons', () => {
  let fixture: ComponentFixture<Coupons>;
  let component: Coupons;
  let element: HTMLElement;
  let mockService: {
    getCoupons: ReturnType<typeof vi.fn>;
    updateCoupon: ReturnType<typeof vi.fn>;
    deleteCoupon: ReturnType<typeof vi.fn>;
  };
  let mockRouter: { navigate: ReturnType<typeof vi.fn> };
  let mockToaster: { success: ReturnType<typeof vi.fn>; danger: ReturnType<typeof vi.fn> };

  const listCalls = (): CouponListQueryParams[] =>
    mockService.getCoupons.mock.calls
      .map(([query]) => query as CouponListQueryParams)
      .filter((query) => query.limit !== 1);

  const couponById = (id: string): Coupon =>
    (component as any).coupons().find((coupon: Coupon) => coupon.id === id);

  const setup = async (shopId: string | null = 'shop-1'): Promise<void> => {
    const params = shopId ? { shopId } : {};
    await TestBed.configureTestingModule({
      imports: [Coupons],
      providers: [
        provideZonelessChangeDetection(),
        ...provideTestQueryClient(),
        { provide: CouponsService, useValue: mockService },
        { provide: Router, useValue: mockRouter },
        { provide: ToasterService, useValue: mockToaster },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(params) },
            paramMap: new BehaviorSubject(convertToParamMap(params)).asObservable(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Coupons);
    component = fixture.componentInstance;
    await flushQueries(fixture);
    element = fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    mockService = {
      getCoupons: vi.fn((query: CouponListQueryParams) => of(buildResponse(query))),
      updateCoupon: vi.fn().mockReturnValue(of({ id: 'c-1' })),
      deleteCoupon: vi.fn().mockReturnValue(of({ message: 'ok' })),
    };
    mockRouter = { navigate: vi.fn() };
    mockToaster = { success: vi.fn(), danger: vi.fn() };
  });

  describe('with shop id', () => {
    beforeEach(async () => {
      await setup();
    });

    it('renders title, rows and tab counters', () => {
      expect(element.textContent).toContain(COUPONS_TEXTS.PAGE_TITLE);
      expect(element.textContent).toContain('WINTER15');
      expect(element.textContent).not.toContain(COUPONS_TEXTS.SHOP_ID_REQUIRED_MESSAGE);

      const tabs = Array.from(element.querySelectorAll('[role="tab"]')).map((tab) =>
        tab.textContent?.replace(/\s+/g, ' ').trim(),
      );
      expect(tabs).toEqual(['Усі25', 'Увімкнені20', 'Вимкнені5']);
    });

    it('requests every coupon by default', () => {
      expect(listCalls()[0]).toEqual({ page: 1, limit: 20, shopId: 'shop-1' });
    });

    it('filters by tab and by the normalized search', async () => {
      (component as any).onTabSelect('disabled');
      (component as any).searchInput.set(' win ');
      (component as any).onApplyFilters();
      await flushQueries(fixture);

      expect(listCalls().at(-1)).toEqual({
        page: 1,
        limit: 20,
        shopId: 'shop-1',
        search: 'WIN',
        isActive: false,
      });

      (component as any).onResetFilters();
      (component as any).onTabSelect('unknown');
      await flushQueries(fixture);
      expect(listCalls().at(-1)).toEqual({ page: 1, limit: 20, shopId: 'shop-1', isActive: false });
    });

    it('changes the page only within range', async () => {
      (component as any).onPageChange(2);
      await flushQueries(fixture);
      expect(listCalls().at(-1)?.page).toBe(2);

      const calls = listCalls().length;
      (component as any).onPageChange(5);
      await flushQueries(fixture);
      expect(listCalls()).toHaveLength(calls);
    });

    it('navigates to create and edit pages', () => {
      (component as any).onCreate();
      (component as any).onEdit('c-1');

      expect(mockRouter.navigate).toHaveBeenCalledWith([
        '/admin/shop',
        'shop-1',
        'coupons',
        'create',
      ]);
      expect(mockRouter.navigate).toHaveBeenCalledWith([
        '/admin/shop',
        'shop-1',
        'coupons',
        'c-1',
        'update',
      ]);
    });

    it('copies the code and reports success or failure', async () => {
      const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error());
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

      (component as any).onCopyCode('WINTER15');
      await flushQueries(fixture);
      expect(mockToaster.success).toHaveBeenCalledWith(
        COUPONS_TEXTS.COPY_SUCCESS_TITLE,
        'WINTER15',
      );

      (component as any).onCopyCode('WINTER15');
      await flushQueries(fixture);
      expect(mockToaster.danger).toHaveBeenCalledWith(
        COUPONS_TEXTS.COPY_ERROR_TITLE,
        COUPONS_TEXTS.COPY_ERROR_MESSAGE,
      );
    });

    it('toggles a coupon and updates the cached row', async () => {
      (component as any).onActiveChange({ id: 'c-1', isActive: false });
      await flushQueries(fixture);

      expect(mockService.updateCoupon).toHaveBeenCalledWith('c-1', { isActive: false });
      expect(mockToaster.success).toHaveBeenCalledWith(COUPONS_TEXTS.DEACTIVATE_SUCCESS_TITLE);

      (component as any).onActiveChange({ id: 'c-1', isActive: true });
      await flushQueries(fixture);
      expect(mockToaster.success).toHaveBeenCalledWith(COUPONS_TEXTS.ACTIVATE_SUCCESS_TITLE);
    });

    it('asks to confirm deletion of an unused coupon and deletes it', async () => {
      (component as any).onDelete(couponById('c-1'));
      await fixture.whenStable();
      expect((component as any).modalMode()).toBe(CouponModalModeEnum.Delete);

      (component as any).onConfirmDelete();
      await flushQueries(fixture);

      expect(mockService.deleteCoupon).toHaveBeenCalledWith('c-1');
      expect(mockToaster.success).toHaveBeenCalledWith(
        COUPONS_TEXTS.DELETE_SUCCESS_TITLE,
        'WINTER15',
      );
      expect((component as any).modalMode()).toBeNull();
    });

    it('offers deactivation instead of deleting a used coupon', async () => {
      (component as any).onDelete(couponById('c-2'));
      await fixture.whenStable();

      expect((component as any).modalMode()).toBe(CouponModalModeEnum.Blocked);
      expect(element.textContent).toContain(COUPONS_TEXTS.MODAL_BLOCKED_TITLE);

      (component as any).onDeactivateSelected();
      await flushQueries(fixture);

      expect(mockService.updateCoupon).toHaveBeenCalledWith('c-2', { isActive: false });
      expect(mockService.deleteCoupon).not.toHaveBeenCalled();
      expect((component as any).modalMode()).toBeNull();
    });

    it('closes the modal and ignores actions without a selection', async () => {
      (component as any).onDelete(couponById('c-1'));
      (component as any).onCloseModal();
      (component as any).onConfirmDelete();
      (component as any).onDeactivateSelected();
      await flushQueries(fixture);

      expect((component as any).modalMode()).toBeNull();
      expect(mockService.deleteCoupon).not.toHaveBeenCalled();
      expect(mockService.updateCoupon).not.toHaveBeenCalled();
    });

    it('shows the empty state when nothing is found', async () => {
      mockService.getCoupons.mockImplementation((query: CouponListQueryParams) =>
        of({ ...buildResponse(query), items: [], total: 0 }),
      );
      (component as any).searchInput.set('none');
      (component as any).onApplyFilters();
      await flushQueries(fixture);

      expect(element.textContent).toContain(COUPONS_TEXTS.EMPTY_TITLE);
    });
  });

  describe('without shop id', () => {
    beforeEach(async () => {
      await setup(null);
    });

    it('shows a warning, skips requests and ignores actions', async () => {
      expect(element.textContent).toContain(COUPONS_TEXTS.SHOP_ID_REQUIRED_MESSAGE);
      expect(mockService.getCoupons).not.toHaveBeenCalled();

      (component as any).onCreate();
      (component as any).onActiveChange({ id: 'c-1', isActive: false });
      await flushQueries(fixture);

      expect(mockRouter.navigate).not.toHaveBeenCalled();
      expect(mockService.updateCoupon).not.toHaveBeenCalled();
    });
  });
});
