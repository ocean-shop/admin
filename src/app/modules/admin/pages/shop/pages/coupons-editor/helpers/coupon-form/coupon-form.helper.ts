import { disabled, pattern, required, SchemaPathTree, validate } from '@angular/forms/signals';
import { COUPON_PERCENT_MAX } from '../../../coupons/constants/coupons.constants';
import {
  formatCouponDiscount,
  formatCouponMinOrder,
  formatCouponPerCustomer,
  resolveCouponStatus,
  resolveCouponType,
} from '../../../coupons/helpers/coupon-mapping/coupon-mapping.helper';
import {
  formatCouponDate,
  formatCouponMoney,
  parseCouponAmount,
  parseCouponDate,
} from '../../../coupons/helpers/coupon-format/coupon-format.helper';
import { CouponPayload, UpdateCouponPayload } from '../../../coupons/models/coupon-payload.model';
import { CouponStatus } from '../../../coupons/models/coupon-status.enum';
import { CouponType } from '../../../coupons/models/coupon-type.enum';
import { CouponApiItem } from '../../../coupons/models/coupon.model';
import {
  COUPON_AMOUNT_INPUT_PATTERN,
  COUPON_AMOUNT_MAX,
  COUPON_CODE_INPUT_PATTERN,
  COUPON_DATE_INPUT_PATTERN,
  COUPON_DATE_INPUT_SEPARATOR,
  COUPON_DATE_PAD_CHAR,
  COUPON_DATE_PART_LENGTH,
  COUPON_DECIMAL_COMMA,
  COUPON_DECIMAL_POINT,
  COUPON_END_OF_DAY,
  COUPON_FORM_DEFAULT_VALUE,
  COUPON_GENERATED_ALPHABET,
  COUPON_GENERATED_LENGTH,
  COUPON_GENERATED_PREFIX,
  COUPON_LIMIT_INPUT_PATTERN,
  COUPON_USAGE_LIMIT_MAX,
  COUPON_USAGE_LIMIT_MIN,
  COUPONS_EDITOR_ICONS,
  COUPONS_EDITOR_TEXTS,
} from '../../constants/coupons-editor.constants';
import { CouponEditorStatus } from '../../models/coupon-editor-status.type';
import { CouponFormData } from '../../models/coupon-form.model';
import { CouponSummaryLine } from '../../models/coupon-summary-line.model';

const TEXTS = COUPONS_EDITOR_TEXTS;

/** Inputs of `type="number"` may hand back numbers; everything is read as a trimmed string. */
const toInputText = (value: unknown): string => String(value ?? '').trim();

/** `"12,5"` → `12.5`; `null` for empty or malformed input (more than 2 decimals too). */
export const parseFormAmount = (value: unknown): number | null => {
  const text = toInputText(value);
  if (!COUPON_AMOUNT_INPUT_PATTERN.test(text)) {
    return null;
  }

  return Number(text.replace(COUPON_DECIMAL_COMMA, COUPON_DECIMAL_POINT));
};

/** Whole positive number within the API limit, else `null`. */
export const parseFormLimit = (value: unknown): number | null => {
  const text = toInputText(value);
  if (!COUPON_LIMIT_INPUT_PATTERN.test(text)) {
    return null;
  }

  const limit = Number(text);
  return limit >= COUPON_USAGE_LIMIT_MIN && limit <= COUPON_USAGE_LIMIT_MAX ? limit : null;
};

/** `YYYY-MM-DD` → local midnight; `null` when empty or malformed. */
export const parseDateInput = (value: string): Date | null => {
  const match = COUPON_DATE_INPUT_PATTERN.exec(value.trim());
  if (!match) {
    return null;
  }

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
};

const padDatePart = (value: number): string =>
  String(value).padStart(COUPON_DATE_PART_LENGTH, COUPON_DATE_PAD_CHAR);

/** Local calendar date of `date` as a date-input value. */
export const toDateInputValue = (date: Date | null): string =>
  date
    ? [date.getFullYear(), padDatePart(date.getMonth() + 1), padDatePart(date.getDate())].join(
        COUPON_DATE_INPUT_SEPARATOR,
      )
    : '';

/** The end date is inclusive, so the coupon works until the last millisecond of that day. */
export const toEndOfDay = (date: Date): Date => {
  const end = new Date(date);
  end.setHours(
    COUPON_END_OF_DAY.HOURS,
    COUPON_END_OF_DAY.MINUTES,
    COUPON_END_OF_DAY.SECONDS,
    COUPON_END_OF_DAY.MS,
  );
  return end;
};

const resolveEndDate = (data: CouponFormData): Date | null => {
  const end = data.noEndDate ? null : parseDateInput(data.endsAt);
  return end ? toEndOfDay(end) : null;
};

const amountError = (value: unknown, allowZero: boolean): string | null => {
  const amount = parseFormAmount(value);
  if (amount === null || (!allowZero && amount <= 0)) {
    return TEXTS.AMOUNT_INVALID;
  }

  return amount > COUPON_AMOUNT_MAX ? TEXTS.AMOUNT_TOO_HIGH : null;
};

const toError = (kind: string, message: string | null): { kind: string; message: string } | null =>
  message ? { kind, message } : null;

/** Field rules; switched-off fields ("Без обмеження") are disabled and skip validation. */
export const applyCouponFormValidators = (path: SchemaPathTree<CouponFormData>): void => {
  required(path.code, { message: TEXTS.CODE_REQUIRED });
  pattern(path.code, COUPON_CODE_INPUT_PATTERN, { message: TEXTS.CODE_INVALID });

  required(path.value, { message: TEXTS.VALUE_REQUIRED });
  validate(path.value, ({ value, valueOf }) => {
    if (!toInputText(value())) {
      return null;
    }

    const amount = parseFormAmount(value());
    const isPercent = valueOf(path.type) === CouponType.Percentage;
    if (amount !== null && amount > 0 && isPercent && amount > COUPON_PERCENT_MAX) {
      return toError('couponValue', TEXTS.VALUE_PERCENT_TOO_HIGH);
    }

    return toError('couponValue', amountError(value(), false));
  });

  disabled(path.maxDiscountAmount, { when: ({ valueOf }) => valueOf(path.unlimitedMaxDiscount) });
  validate(path.maxDiscountAmount, ({ value, valueOf }) => {
    if (valueOf(path.type) !== CouponType.Percentage || valueOf(path.unlimitedMaxDiscount)) {
      return null;
    }

    return toInputText(value())
      ? toError('couponMaxDiscount', amountError(value(), false))
      : toError('couponMaxDiscount', TEXTS.MAX_DISCOUNT_REQUIRED);
  });

  validate(path.minOrderAmount, ({ value }) =>
    toInputText(value()) ? toError('couponMinOrder', amountError(value(), true)) : null,
  );

  disabled(path.endsAt, { when: ({ valueOf }) => valueOf(path.noEndDate) });
  validate(path.endsAt, ({ value, valueOf }) => {
    if (valueOf(path.noEndDate)) {
      return null;
    }

    const end = parseDateInput(value());
    if (!end) {
      return toError('couponEndsAt', TEXTS.ENDS_AT_REQUIRED);
    }

    const start = parseDateInput(valueOf(path.startsAt));
    return start && end.getTime() < start.getTime()
      ? toError('couponEndsAt', TEXTS.ENDS_AT_BEFORE_START)
      : null;
  });

  disabled(path.usageLimit, { when: ({ valueOf }) => valueOf(path.unlimitedUsage) });
  validate(path.usageLimit, ({ value, valueOf }) =>
    valueOf(path.unlimitedUsage) || parseFormLimit(value()) !== null
      ? null
      : toError('couponUsageLimit', TEXTS.LIMIT_INVALID),
  );

  disabled(path.usageLimitPerCustomer, {
    when: ({ valueOf }) => valueOf(path.unlimitedPerCustomer),
  });
  validate(path.usageLimitPerCustomer, ({ value, valueOf }) =>
    valueOf(path.unlimitedPerCustomer) || parseFormLimit(value()) !== null
      ? null
      : toError('couponPerCustomer', TEXTS.LIMIT_INVALID),
  );
};

const toAmountInput = (value: string | number | null | undefined): string => {
  const amount = parseCouponAmount(value);
  return amount === null ? '' : String(amount);
};

const toLimitInput = (value: number | null | undefined): string =>
  typeof value === 'number' && value > 0 ? String(value) : '';

/** API → form; missing values fall back to the "new coupon" defaults. */
export const mapCouponToFormData = (item: CouponApiItem): CouponFormData => {
  const maxDiscount = toAmountInput(item.maxDiscountAmount);
  const endsAt = toDateInputValue(parseCouponDate(item.endsAt));
  const usageLimit = toLimitInput(item.usageLimit);
  const perCustomer = toLimitInput(item.usageLimitPerCustomer);

  return {
    code: item.code?.trim() ?? '',
    isActive: item.isActive !== false,
    type: resolveCouponType(item.type),
    value: toAmountInput(item.value),
    maxDiscountAmount: maxDiscount,
    unlimitedMaxDiscount: !maxDiscount,
    minOrderAmount: toAmountInput(item.minOrderAmount),
    excludeSaleItems: item.excludeSaleItems ?? COUPON_FORM_DEFAULT_VALUE.excludeSaleItems,
    startsAt: toDateInputValue(parseCouponDate(item.startsAt)),
    endsAt,
    noEndDate: !endsAt,
    usageLimit,
    unlimitedUsage: !usageLimit,
    usageLimitPerCustomer: perCustomer,
    unlimitedPerCustomer: !perCustomer,
  };
};

/** Form → API body; switched-off limits and dates are sent as `null`. */
export const buildCouponPayload = (data: CouponFormData): CouponPayload => {
  const minOrderAmount = parseFormAmount(data.minOrderAmount);
  const startsAt = parseDateInput(data.startsAt);
  const endsAt = resolveEndDate(data);

  return {
    code: data.code.trim().toUpperCase(),
    type: data.type,
    value: parseFormAmount(data.value) ?? 0,
    minOrderAmount: minOrderAmount ? minOrderAmount : null,
    maxDiscountAmount:
      data.type === CouponType.Percentage && !data.unlimitedMaxDiscount
        ? parseFormAmount(data.maxDiscountAmount)
        : null,
    startsAt: startsAt ? startsAt.toISOString() : null,
    endsAt: endsAt ? endsAt.toISOString() : null,
    usageLimit: data.unlimitedUsage ? null : parseFormLimit(data.usageLimit),
    usageLimitPerCustomer: data.unlimitedPerCustomer
      ? null
      : parseFormLimit(data.usageLimitPerCustomer),
    excludeSaleItems: data.excludeSaleItems,
    isActive: data.isActive,
  };
};

/**
 * Only the fields whose payload value changed, so untouched dates keep their exact
 * server time instead of being rounded to the day.
 */
export const buildCouponUpdatePayload = (
  current: CouponFormData,
  saved: CouponFormData,
): UpdateCouponPayload => {
  const next = buildCouponPayload(current);
  const previous = buildCouponPayload(saved);

  return (Object.keys(next) as (keyof CouponPayload)[]).reduce<UpdateCouponPayload>(
    (payload, key) => (next[key] === previous[key] ? payload : { ...payload, [key]: next[key] }),
    {},
  );
};

export const isCouponFormDirty = (current: CouponFormData, saved: CouponFormData): boolean =>
  Object.keys(buildCouponUpdatePayload(current, saved)).length > 0;

/** `OCEAN-` + random readable characters; `random` is injectable for tests. */
export const generateCouponCode = (random: () => number = Math.random): string =>
  COUPON_GENERATED_PREFIX +
  Array.from(
    { length: COUPON_GENERATED_LENGTH },
    () => COUPON_GENERATED_ALPHABET[Math.floor(random() * COUPON_GENERATED_ALPHABET.length)],
  ).join('');

/** Status the coupon would have right now with the typed values. */
export const resolveCouponPreviewStatus = (
  data: CouponFormData,
  usedCount: number,
  now: Date,
): CouponStatus =>
  resolveCouponStatus(
    {
      isActive: data.isActive,
      startsAt: parseDateInput(data.startsAt),
      endsAt: resolveEndDate(data),
      usageLimit: data.unlimitedUsage ? null : parseFormLimit(data.usageLimit),
      usedCount,
    },
    now,
  );

const buildDiscountLine = (data: CouponFormData): string => {
  const value = parseFormAmount(data.value) ?? 0;
  const target = data.excludeSaleItems
    ? TEXTS.SUMMARY_TARGET_EXCLUDE_SALE
    : TEXTS.SUMMARY_TARGET_ALL;
  const base = `${TEXTS.SUMMARY_DISCOUNT_PREFIX} ${formatCouponDiscount(data.type, value)} ${target}`;
  if (data.type === CouponType.Fixed) {
    return base;
  }

  const cap = data.unlimitedMaxDiscount ? null : parseFormAmount(data.maxDiscountAmount);
  return cap
    ? `${base}, ${TEXTS.SUMMARY_CAP_PREFIX} ${formatCouponMoney(cap)}`
    : `${base}, ${TEXTS.SUMMARY_UNCAPPED}`;
};

const buildPeriodLine = (data: CouponFormData): string => {
  const start = parseDateInput(data.startsAt);
  const end = data.noEndDate ? null : parseDateInput(data.endsAt);
  const from = start
    ? `${TEXTS.SUMMARY_STARTS_PREFIX} ${formatCouponDate(start)}`
    : TEXTS.SUMMARY_STARTS_NOW;

  return end
    ? `${from} ${TEXTS.SUMMARY_ENDS_PREFIX} ${formatCouponDate(end)} ${TEXTS.SUMMARY_ENDS_INCLUSIVE}`
    : `${from}, ${TEXTS.SUMMARY_NO_END}`;
};

const buildLimitsLine = (data: CouponFormData): string => {
  const total = data.unlimitedUsage ? null : parseFormLimit(data.usageLimit);
  const perCustomer = data.unlimitedPerCustomer ? null : parseFormLimit(data.usageLimitPerCustomer);
  const totalText = total
    ? `${TEXTS.SUMMARY_TOTAL_PREFIX} ${total}`
    : `${TEXTS.SUMMARY_TOTAL_PREFIX} ${TEXTS.UNLIMITED_LABEL.toLowerCase()}`;

  return `${totalText}, ${formatCouponPerCustomer(perCustomer)}`;
};

/** Plain-language rules of the coupon for the summary card. */
export const buildCouponSummary = (data: CouponFormData): CouponSummaryLine[] => {
  const minOrder = parseFormAmount(data.minOrderAmount);

  return [
    { icon: COUPONS_EDITOR_ICONS.SUMMARY_DISCOUNT, text: buildDiscountLine(data) },
    {
      icon: COUPONS_EDITOR_ICONS.SUMMARY_MIN_ORDER,
      text: minOrder
        ? `${TEXTS.SUMMARY_MIN_ORDER_PREFIX} ${formatCouponMinOrder(minOrder)}`
        : TEXTS.SUMMARY_ANY_AMOUNT,
    },
    { icon: COUPONS_EDITOR_ICONS.SUMMARY_PERIOD, text: buildPeriodLine(data) },
    { icon: COUPONS_EDITOR_ICONS.SUMMARY_LIMITS, text: buildLimitsLine(data) },
    { icon: COUPONS_EDITOR_ICONS.SUMMARY_SINGLE, text: TEXTS.SUMMARY_SINGLE_COUPON },
  ];
};

/** Errors are reported once the user has touched the form (or tried to save). */
export const resolveCouponEditorStatus = (
  isInvalid: boolean,
  isTouched: boolean,
  isDirty: boolean,
  isEditMode: boolean,
): CouponEditorStatus => {
  if (isInvalid && isTouched) {
    return 'invalid';
  }

  if (!isEditMode) {
    return 'pristine';
  }

  return isDirty ? 'dirty' : 'clean';
};
