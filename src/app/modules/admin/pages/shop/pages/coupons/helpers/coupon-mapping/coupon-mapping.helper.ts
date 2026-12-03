import { calculateTotalPages } from '@core/helpers/pagination/pagination.helper';
import { TabItem } from '@ui/tabs/models/tab-item.model';
import {
  COUPON_FORMAT_TEXTS,
  COUPON_LIST_SEPARATOR,
  COUPON_MINUS_SIGN,
  COUPON_PERCENT_MAX,
  COUPON_PERCENT_SIGN,
  COUPON_RANGE_SEPARATOR,
  COUPON_STATUS_BADGE_TONES,
  COUPON_STATUS_LABELS,
  COUPON_USAGE_SEPARATOR,
  COUPONS_TAB_ACTIVE_FILTER,
} from '../../constants/coupons.constants';
import { CouponCounts } from '../../models/coupon-counts.type';
import { CouponPeriod } from '../../models/coupon-period.model';
import { CouponStatus } from '../../models/coupon-status.enum';
import { CouponStatusRules } from '../../models/coupon-status-rules.model';
import { CouponTab } from '../../models/coupon-tab.type';
import { CouponTabOption } from '../../models/coupon-tab-option.model';
import { CouponType } from '../../models/coupon-type.enum';
import { Coupon, CouponApiItem, CouponListResponse } from '../../models/coupon.model';
import {
  countCouponDaysBetween,
  formatCouponDate,
  formatCouponDays,
  formatCouponMoney,
  formatCouponNumber,
  parseCouponAmount,
  parseCouponDate,
} from '../coupon-format/coupon-format.helper';

/** Unknown types are treated as a percentage, the API default for most coupons. */
export const resolveCouponType = (value: string | null | undefined): CouponType =>
  value === CouponType.Fixed ? CouponType.Fixed : CouponType.Percentage;

const toCount = (value: number | null | undefined): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;

const toLimit = (value: number | null | undefined): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;

/** Disabled wins; then the period; a used-up limit only matters inside the period. */
export const resolveCouponStatus = (rules: CouponStatusRules, now: Date): CouponStatus => {
  if (!rules.isActive) {
    return CouponStatus.Disabled;
  }

  if (rules.startsAt && rules.startsAt.getTime() > now.getTime()) {
    return CouponStatus.Scheduled;
  }

  if (rules.endsAt && rules.endsAt.getTime() < now.getTime()) {
    return CouponStatus.Expired;
  }

  if (rules.usageLimit !== null && rules.usedCount >= rules.usageLimit) {
    return CouponStatus.Exhausted;
  }

  return CouponStatus.Active;
};

const buildPeriodLabel = (startsAt: Date | null, endsAt: Date | null): string => {
  if (startsAt && endsAt) {
    return `${formatCouponDate(startsAt)}${COUPON_RANGE_SEPARATOR}${formatCouponDate(endsAt)}`;
  }

  if (startsAt) {
    return `${COUPON_FORMAT_TEXTS.PERIOD_FROM_PREFIX} ${formatCouponDate(startsAt)}`;
  }

  return endsAt
    ? `${COUPON_FORMAT_TEXTS.PERIOD_UNTIL_PREFIX} ${formatCouponDate(endsAt)}`
    : COUPON_FORMAT_TEXTS.PERIOD_UNLIMITED;
};

const buildPeriodHint = (startsAt: Date | null, endsAt: Date | null, now: Date): string => {
  if (!startsAt && !endsAt) {
    return COUPON_FORMAT_TEXTS.PERIOD_ALWAYS;
  }

  if (startsAt && startsAt.getTime() > now.getTime()) {
    return `${COUPON_FORMAT_TEXTS.PERIOD_STARTS_IN_PREFIX} ${formatCouponDays(countCouponDaysBetween(now, startsAt))}`;
  }

  if (!endsAt) {
    return COUPON_FORMAT_TEXTS.PERIOD_OPEN_ENDED;
  }

  return endsAt.getTime() < now.getTime()
    ? `${COUPON_FORMAT_TEXTS.PERIOD_ENDED_PREFIX} ${formatCouponDate(endsAt)}`
    : `${COUPON_FORMAT_TEXTS.PERIOD_LEFT_PREFIX} ${formatCouponDays(countCouponDaysBetween(now, endsAt))}`;
};

/** Period cell: `01.12.2026 – 31.12.2026` / `ще 28 днів`. */
export const buildCouponPeriod = (
  startsAt: Date | null,
  endsAt: Date | null,
  now: Date,
): CouponPeriod => ({
  label: buildPeriodLabel(startsAt, endsAt),
  hint: buildPeriodHint(startsAt, endsAt, now),
});

/** `−15%` or `−200 ₴`. */
export const formatCouponDiscount = (type: CouponType, value: number): string =>
  type === CouponType.Fixed
    ? `${COUPON_MINUS_SIGN}${formatCouponMoney(value)}`
    : `${COUPON_MINUS_SIGN}${formatCouponNumber(value)}${COUPON_PERCENT_SIGN}`;

const buildDiscountHint = (type: CouponType, maxDiscount: number | null): string => {
  if (type === CouponType.Fixed) {
    return COUPON_FORMAT_TEXTS.DISCOUNT_FIXED;
  }

  return maxDiscount
    ? `${COUPON_FORMAT_TEXTS.DISCOUNT_MAX_PREFIX} ${formatCouponMoney(maxDiscount)}`
    : COUPON_FORMAT_TEXTS.DISCOUNT_UNCAPPED;
};

/** `від 1 000 ₴` or the "no minimum" phrase for an empty / zero amount. */
export const formatCouponMinOrder = (amount: number | null): string =>
  amount
    ? `${COUPON_FORMAT_TEXTS.MIN_ORDER_PREFIX} ${formatCouponMoney(amount)}`
    : COUPON_FORMAT_TEXTS.MIN_ORDER_NONE;

/** `по 1 на покупця` or the "no limit" phrase. */
export const formatCouponPerCustomer = (limit: number | null): string =>
  limit
    ? `${COUPON_FORMAT_TEXTS.PER_CUSTOMER_PREFIX} ${limit} ${COUPON_FORMAT_TEXTS.PER_CUSTOMER_SUFFIX}`
    : COUPON_FORMAT_TEXTS.PER_CUSTOMER_UNLIMITED;

const buildPerCustomerLabel = (usageLimit: number | null, perCustomer: number | null): string => {
  const perCustomerLabel = formatCouponPerCustomer(perCustomer);
  return usageLimit
    ? perCustomerLabel
    : `${COUPON_FORMAT_TEXTS.USAGE_NO_TOTAL_LIMIT}${COUPON_LIST_SEPARATOR}${perCustomerLabel}`;
};

export const mapCoupon = (item: CouponApiItem, now: Date): Coupon => {
  const type = resolveCouponType(item.type);
  const value = parseCouponAmount(item.value) ?? 0;
  const startsAt = parseCouponDate(item.startsAt);
  const endsAt = parseCouponDate(item.endsAt);
  const usageLimit = toLimit(item.usageLimit);
  const usedCount = toCount(item.usedCount);
  const isActive = item.isActive !== false;
  const status = resolveCouponStatus({ isActive, startsAt, endsAt, usageLimit, usedCount }, now);
  const period = buildCouponPeriod(startsAt, endsAt, now);

  return {
    id: item.id,
    code: item.code?.trim() ?? '',
    isActive,
    usedCount,
    status,
    statusLabel: COUPON_STATUS_LABELS[status],
    statusTone: COUPON_STATUS_BADGE_TONES[status],
    discountLabel: formatCouponDiscount(type, value),
    discountHint: buildDiscountHint(type, parseCouponAmount(item.maxDiscountAmount)),
    minOrderLabel: formatCouponMinOrder(parseCouponAmount(item.minOrderAmount)),
    excludeSaleItems: item.excludeSaleItems !== false,
    periodLabel: period.label,
    periodHint: period.hint,
    usageLabel: usageLimit
      ? `${usedCount}${COUPON_USAGE_SEPARATOR}${usageLimit}`
      : String(usedCount),
    usagePercent: usageLimit
      ? Math.min(COUPON_PERCENT_MAX, Math.round((usedCount / usageLimit) * COUPON_PERCENT_MAX))
      : null,
    isUsageExhausted: usageLimit !== null && usedCount >= usageLimit,
    perCustomerLabel: buildPerCustomerLabel(usageLimit, toLimit(item.usageLimitPerCustomer)),
  };
};

/** Codes are stored upper-cased; the API searches with `ILIKE`, so case only matters for display. */
export const normalizeCouponSearch = (term: string): string => term.trim().toUpperCase();

export const resolveCouponTabFilter = (tab: CouponTab): boolean | undefined =>
  COUPONS_TAB_ACTIVE_FILTER[tab];

/** Pairs every tab with the `total` of its count request (same order as `tabs`). */
export const buildCouponCounts = (
  tabs: CouponTabOption[],
  responses: CouponListResponse[],
): CouponCounts =>
  tabs.reduce(
    (counts, tab, index) => ({ ...counts, [tab.value]: Math.max(0, responses[index]?.total ?? 0) }),
    {} as CouponCounts,
  );

export const buildCouponTabItems = (
  tabs: CouponTabOption[],
  counts: CouponCounts | undefined,
): TabItem[] =>
  tabs.map((tab) => {
    const count = counts?.[tab.value];
    return count === undefined ? { ...tab } : { ...tab, countLabel: String(count) };
  });

/**
 * Optimistic cache update after toggling `isActive`: on the `all` tab the row stays,
 * on a filtered tab it leaves the page because it no longer matches.
 */
export const applyCouponActiveChange = (
  response: CouponListResponse | undefined,
  id: string,
  isActive: boolean,
  tab: CouponTab,
): CouponListResponse | undefined => {
  if (!response || !response.items.some((item) => item.id === id)) {
    return response;
  }

  const filter = resolveCouponTabFilter(tab);
  if (filter === undefined || filter === isActive) {
    return {
      ...response,
      items: response.items.map((item) => (item.id === id ? { ...item, isActive } : item)),
    };
  }

  const total = Math.max(0, response.total - 1);
  return {
    ...response,
    items: response.items.filter((item) => item.id !== id),
    total,
    totalPages: calculateTotalPages(total, response.limit),
  };
};
