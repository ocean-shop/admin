import {
  COUPON_FORMAT_TEXTS,
  COUPON_STATUS_LABELS,
  COUPONS_TABS,
} from '../../constants/coupons.constants';
import { CouponStatus } from '../../models/coupon-status.enum';
import { CouponType } from '../../models/coupon-type.enum';
import { CouponApiItem, CouponListResponse } from '../../models/coupon.model';
import {
  applyCouponActiveChange,
  buildCouponCounts,
  buildCouponPeriod,
  buildCouponTabItems,
  formatCouponDiscount,
  formatCouponMinOrder,
  formatCouponPerCustomer,
  mapCoupon,
  normalizeCouponSearch,
  resolveCouponStatus,
  resolveCouponTabFilter,
  resolveCouponType,
} from './coupon-mapping.helper';

const NOW = new Date(2026, 11, 3, 12);
const day = (date: number, month = 11, year = 2026): Date => new Date(year, month, date);

const rules = {
  isActive: true,
  startsAt: null,
  endsAt: null,
  usageLimit: null,
  usedCount: 0,
};

const buildResponse = (items: CouponApiItem[]): CouponListResponse => ({
  items,
  total: items.length,
  page: 1,
  limit: 20,
  totalPages: 1,
});

describe('coupon-mapping helper', () => {
  describe('resolveCouponStatus', () => {
    it('returns disabled first, then scheduled, expired, exhausted and active', () => {
      expect(resolveCouponStatus({ ...rules, isActive: false, startsAt: day(10) }, NOW)).toBe(
        CouponStatus.Disabled,
      );
      expect(resolveCouponStatus({ ...rules, startsAt: day(10) }, NOW)).toBe(
        CouponStatus.Scheduled,
      );
      expect(resolveCouponStatus({ ...rules, endsAt: day(1) }, NOW)).toBe(CouponStatus.Expired);
      expect(resolveCouponStatus({ ...rules, usageLimit: 5, usedCount: 5 }, NOW)).toBe(
        CouponStatus.Exhausted,
      );
      expect(resolveCouponStatus({ ...rules, usageLimit: 5, usedCount: 4 }, NOW)).toBe(
        CouponStatus.Active,
      );
    });
  });

  it('treats unknown types as percentage', () => {
    expect(resolveCouponType('fixed')).toBe(CouponType.Fixed);
    expect(resolveCouponType('other')).toBe(CouponType.Percentage);
    expect(resolveCouponType(null)).toBe(CouponType.Percentage);
  });

  describe('buildCouponPeriod', () => {
    it('describes an unlimited period', () => {
      expect(buildCouponPeriod(null, null, NOW)).toEqual({
        label: COUPON_FORMAT_TEXTS.PERIOD_UNLIMITED,
        hint: COUPON_FORMAT_TEXTS.PERIOD_ALWAYS,
      });
    });

    it('describes an open-ended period that already started', () => {
      expect(buildCouponPeriod(day(1), null, NOW)).toEqual({
        label: 'з 01.12.2026',
        hint: COUPON_FORMAT_TEXTS.PERIOD_OPEN_ENDED,
      });
    });

    it('counts days until a scheduled start', () => {
      expect(buildCouponPeriod(day(25), day(7, 0, 2027), NOW)).toEqual({
        label: '25.12.2026 – 07.01.2027',
        hint: 'почнеться через 22 дні',
      });
    });

    it('counts days left and reports an ended period', () => {
      expect(buildCouponPeriod(null, day(31, 11), NOW)).toEqual({
        label: 'до 31.12.2026',
        hint: 'ще 28 днів',
      });
      expect(buildCouponPeriod(day(27, 10), day(30, 10), NOW).hint).toBe('завершився 30.11.2026');
    });
  });

  it('formats discount, min order and per-customer phrases', () => {
    expect(formatCouponDiscount(CouponType.Percentage, 15)).toBe('−15%');
    expect(formatCouponDiscount(CouponType.Fixed, 200)).toBe('−200 ₴');
    expect(formatCouponMinOrder(1000)).toBe('від 1 000 ₴');
    expect(formatCouponMinOrder(0)).toBe(COUPON_FORMAT_TEXTS.MIN_ORDER_NONE);
    expect(formatCouponMinOrder(null)).toBe(COUPON_FORMAT_TEXTS.MIN_ORDER_NONE);
    expect(formatCouponPerCustomer(2)).toBe('по 2 на покупця');
    expect(formatCouponPerCustomer(null)).toBe(COUPON_FORMAT_TEXTS.PER_CUSTOMER_UNLIMITED);
  });

  describe('mapCoupon', () => {
    it('maps a capped percentage coupon with a usage limit', () => {
      const coupon = mapCoupon(
        {
          id: 'c-1',
          code: ' WINTER15 ',
          type: 'percentage',
          value: '15.00',
          maxDiscountAmount: '500.00',
          minOrderAmount: '1000.00',
          startsAt: day(1).toISOString(),
          endsAt: day(31).toISOString(),
          usageLimit: 200,
          usageLimitPerCustomer: 1,
          usedCount: 34,
          excludeSaleItems: true,
          isActive: true,
        },
        NOW,
      );

      expect(coupon).toEqual(
        expect.objectContaining({
          id: 'c-1',
          code: 'WINTER15',
          status: CouponStatus.Active,
          statusLabel: COUPON_STATUS_LABELS[CouponStatus.Active],
          statusTone: 'success',
          discountLabel: '−15%',
          discountHint: 'не більше 500 ₴',
          minOrderLabel: 'від 1 000 ₴',
          excludeSaleItems: true,
          usageLabel: '34 / 200',
          usagePercent: 17,
          isUsageExhausted: false,
          perCustomerLabel: 'по 1 на покупця',
        }),
      );
    });

    it('falls back for missing values and an uncapped percentage', () => {
      const coupon = mapCoupon({ id: 'c-2' }, NOW);

      expect(coupon).toEqual(
        expect.objectContaining({
          code: '',
          isActive: true,
          usedCount: 0,
          discountLabel: '−0%',
          discountHint: COUPON_FORMAT_TEXTS.DISCOUNT_UNCAPPED,
          excludeSaleItems: true,
          usageLabel: '0',
          usagePercent: null,
          perCustomerLabel: `${COUPON_FORMAT_TEXTS.USAGE_NO_TOTAL_LIMIT} · ${COUPON_FORMAT_TEXTS.PER_CUSTOMER_UNLIMITED}`,
        }),
      );
    });

    it('maps a fixed, exhausted coupon and caps the usage bar at 100%', () => {
      const coupon = mapCoupon(
        {
          id: 'c-3',
          code: 'BF',
          type: 'fixed',
          value: 200,
          usageLimit: 10,
          usedCount: 12,
          excludeSaleItems: false,
          isActive: true,
        },
        NOW,
      );

      expect(coupon.discountHint).toBe(COUPON_FORMAT_TEXTS.DISCOUNT_FIXED);
      expect(coupon.status).toBe(CouponStatus.Exhausted);
      expect(coupon.usagePercent).toBe(100);
      expect(coupon.isUsageExhausted).toBe(true);
      expect(coupon.excludeSaleItems).toBe(false);
    });
  });

  it('normalizes the search term and resolves tab filters', () => {
    expect(normalizeCouponSearch('  winter ')).toBe('WINTER');
    expect(resolveCouponTabFilter('all')).toBeUndefined();
    expect(resolveCouponTabFilter('active')).toBe(true);
    expect(resolveCouponTabFilter('disabled')).toBe(false);
  });

  it('builds tab counts and tab items', () => {
    const counts = buildCouponCounts(COUPONS_TABS, [
      { ...buildResponse([]), total: 7 },
      { ...buildResponse([]), total: 5 },
    ]);

    expect(counts).toEqual({ all: 7, active: 5, disabled: 0 });
    expect(buildCouponTabItems(COUPONS_TABS, counts)[0]).toEqual({
      value: 'all',
      label: 'Усі',
      countLabel: '7',
    });
    expect(buildCouponTabItems(COUPONS_TABS, undefined)[1]).toEqual({
      value: 'active',
      label: 'Увімкнені',
    });
  });

  describe('applyCouponActiveChange', () => {
    const response = buildResponse([
      { id: 'c-1', isActive: true },
      { id: 'c-2', isActive: true },
    ]);

    it('returns the response untouched when it is missing or has no such row', () => {
      expect(applyCouponActiveChange(undefined, 'c-1', false, 'all')).toBeUndefined();
      expect(applyCouponActiveChange(response, 'nope', false, 'all')).toBe(response);
    });

    it('updates the row in place on the all tab or a matching tab', () => {
      expect(applyCouponActiveChange(response, 'c-1', false, 'all')?.items[0].isActive).toBe(false);
      expect(applyCouponActiveChange(response, 'c-1', true, 'active')?.items).toHaveLength(2);
    });

    it('drops the row when it leaves the filtered tab', () => {
      const next = applyCouponActiveChange(response, 'c-1', false, 'active');

      expect(next?.items.map((item) => item.id)).toEqual(['c-2']);
      expect(next?.total).toBe(1);
      expect(next?.totalPages).toBe(1);
    });
  });
});
