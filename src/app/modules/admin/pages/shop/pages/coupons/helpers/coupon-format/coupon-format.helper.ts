import {
  COUPON_CURRENCY_SIGN,
  COUPON_DATE_FORMAT,
  COUPON_DAY_WORDS,
  COUPON_LOCALE,
  COUPON_MONEY_MAX_FRACTION_DIGITS,
  COUPON_MS_IN_DAY,
  COUPON_PLURAL_LOCALE,
} from '../../constants/coupons.constants';

const WHITESPACE_PATTERN = /\s/g;

/** NUMERIC columns arrive as strings (`"15.00"`); anything not finite becomes `null`. */
export const parseCouponAmount = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/** Valid ISO date or `null`. */
export const parseCouponDate = (value: string | null | undefined): Date | null => {
  const normalized = value?.trim();
  if (!normalized) {
    return null;
  }

  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

/** `1 500 ₴`, `99,5 ₴`; Intl's narrow spaces become plain ones. */
export const formatCouponMoney = (value: number): string =>
  `${new Intl.NumberFormat(COUPON_LOCALE, {
    maximumFractionDigits: COUPON_MONEY_MAX_FRACTION_DIGITS,
  })
    .format(value)
    .replace(WHITESPACE_PATTERN, ' ')} ${COUPON_CURRENCY_SIGN}`;

/** `15`, `12,5` */
export const formatCouponNumber = (value: number): string =>
  new Intl.NumberFormat(COUPON_LOCALE, {
    maximumFractionDigits: COUPON_MONEY_MAX_FRACTION_DIGITS,
  })
    .format(value)
    .replace(WHITESPACE_PATTERN, ' ');

/** `03.12.2026` */
export const formatCouponDate = (date: Date): string =>
  date.toLocaleDateString(COUPON_LOCALE, COUPON_DATE_FORMAT);

/** `1 день`, `3 дні`, `12 днів` */
export const formatCouponDays = (days: number): string =>
  `${days} ${COUPON_DAY_WORDS[new Intl.PluralRules(COUPON_PLURAL_LOCALE).select(days)]}`;

/** Whole days from `from` to `to`, rounded up (a partial day counts as one). */
export const countCouponDaysBetween = (from: Date, to: Date): number =>
  Math.max(0, Math.ceil((to.getTime() - from.getTime()) / COUPON_MS_IN_DAY));
