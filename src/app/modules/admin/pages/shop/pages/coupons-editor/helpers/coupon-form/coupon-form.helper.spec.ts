import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FieldTree, form } from '@angular/forms/signals';
import { CouponStatus } from '../../../coupons/models/coupon-status.enum';
import { CouponType } from '../../../coupons/models/coupon-type.enum';
import {
  COUPON_FORM_DEFAULT_VALUE,
  COUPON_GENERATED_PREFIX,
  COUPONS_EDITOR_TEXTS,
} from '../../constants/coupons-editor.constants';
import { CouponFormData } from '../../models/coupon-form.model';
import {
  applyCouponFormValidators,
  buildCouponPayload,
  buildCouponSummary,
  buildCouponUpdatePayload,
  generateCouponCode,
  isCouponFormDirty,
  mapCouponToFormData,
  parseDateInput,
  parseFormAmount,
  parseFormLimit,
  resolveCouponEditorStatus,
  resolveCouponPreviewStatus,
  toDateInputValue,
  toEndOfDay,
} from './coupon-form.helper';

const VALID: CouponFormData = {
  ...COUPON_FORM_DEFAULT_VALUE,
  code: 'winter15',
  value: '15',
};

const NOW = new Date(2026, 11, 3, 12);

describe('coupon-form helper', () => {
  describe('parsers', () => {
    it('parses amounts with a dot or comma and at most two decimals', () => {
      expect(parseFormAmount('12,5')).toBe(12.5);
      expect(parseFormAmount(' 100.25 ')).toBe(100.25);
      expect(parseFormAmount(40)).toBe(40);
      expect(parseFormAmount('1.234')).toBeNull();
      expect(parseFormAmount('-1')).toBeNull();
      expect(parseFormAmount('')).toBeNull();
      expect(parseFormAmount(null)).toBeNull();
    });

    it('parses whole limits within 1..1 000 000', () => {
      expect(parseFormLimit('200')).toBe(200);
      expect(parseFormLimit('0')).toBeNull();
      expect(parseFormLimit('1000001')).toBeNull();
      expect(parseFormLimit('1.5')).toBeNull();
    });

    it('converts date-input values to local dates and back', () => {
      expect(parseDateInput('2026-12-31')).toEqual(new Date(2026, 11, 31));
      expect(parseDateInput('31.12.2026')).toBeNull();
      expect(parseDateInput('')).toBeNull();
      expect(toDateInputValue(new Date(2026, 0, 5))).toBe('2026-01-05');
      expect(toDateInputValue(null)).toBe('');
      expect(toEndOfDay(new Date(2026, 11, 31))).toEqual(new Date(2026, 11, 31, 23, 59, 59, 999));
    });
  });

  describe('mapCouponToFormData', () => {
    it('maps a full coupon', () => {
      expect(
        mapCouponToFormData({
          id: 'c-1',
          code: ' WINTER15 ',
          type: 'percentage',
          value: '15.00',
          maxDiscountAmount: '500.00',
          minOrderAmount: '1000.00',
          startsAt: new Date(2026, 11, 1).toISOString(),
          endsAt: new Date(2026, 11, 31, 23, 59, 59, 999).toISOString(),
          usageLimit: 200,
          usageLimitPerCustomer: 1,
          excludeSaleItems: false,
          isActive: false,
        }),
      ).toEqual({
        code: 'WINTER15',
        isActive: false,
        type: CouponType.Percentage,
        value: '15',
        maxDiscountAmount: '500',
        unlimitedMaxDiscount: false,
        minOrderAmount: '1000',
        excludeSaleItems: false,
        startsAt: '2026-12-01',
        endsAt: '2026-12-31',
        noEndDate: false,
        usageLimit: '200',
        unlimitedUsage: false,
        usageLimitPerCustomer: '1',
        unlimitedPerCustomer: false,
      });
    });

    it('falls back for missing values', () => {
      expect(mapCouponToFormData({ id: 'c-2', type: 'fixed' })).toEqual(
        expect.objectContaining({
          code: '',
          isActive: true,
          type: CouponType.Fixed,
          value: '',
          unlimitedMaxDiscount: true,
          excludeSaleItems: true,
          noEndDate: true,
          unlimitedUsage: true,
          unlimitedPerCustomer: true,
        }),
      );
    });
  });

  describe('buildCouponPayload', () => {
    it('sends nulls for switched-off limits and empty dates', () => {
      expect(buildCouponPayload({ ...VALID, maxDiscountAmount: '300' })).toEqual({
        code: 'WINTER15',
        type: CouponType.Percentage,
        value: 15,
        minOrderAmount: null,
        maxDiscountAmount: null,
        startsAt: null,
        endsAt: null,
        usageLimit: null,
        usageLimitPerCustomer: 1,
        excludeSaleItems: true,
        isActive: true,
      });
    });

    it('sends the cap, limits and an inclusive period when set', () => {
      const payload = buildCouponPayload({
        ...VALID,
        maxDiscountAmount: '300',
        unlimitedMaxDiscount: false,
        minOrderAmount: '1000',
        startsAt: '2026-12-01',
        endsAt: '2026-12-31',
        noEndDate: false,
        usageLimit: '200',
        unlimitedUsage: false,
        unlimitedPerCustomer: true,
      });

      expect(payload).toEqual(
        expect.objectContaining({
          maxDiscountAmount: 300,
          minOrderAmount: 1000,
          startsAt: new Date(2026, 11, 1).toISOString(),
          endsAt: new Date(2026, 11, 31, 23, 59, 59, 999).toISOString(),
          usageLimit: 200,
          usageLimitPerCustomer: null,
        }),
      );
    });

    it('never sends a cap for a fixed discount', () => {
      expect(
        buildCouponPayload({
          ...VALID,
          type: CouponType.Fixed,
          maxDiscountAmount: '300',
          unlimitedMaxDiscount: false,
        }).maxDiscountAmount,
      ).toBeNull();
    });
  });

  it('builds an update payload of changed fields only and detects dirtiness', () => {
    expect(buildCouponUpdatePayload(VALID, VALID)).toEqual({});
    expect(isCouponFormDirty(VALID, VALID)).toBe(false);
    expect(buildCouponUpdatePayload({ ...VALID, isActive: false, value: '20' }, VALID)).toEqual({
      isActive: false,
      value: 20,
    });
    expect(isCouponFormDirty({ ...VALID, code: 'OTHER' }, VALID)).toBe(true);
  });

  it('generates readable codes', () => {
    expect(generateCouponCode(() => 0)).toBe(`${COUPON_GENERATED_PREFIX}AAAAA`);
    expect(generateCouponCode()).toMatch(/^OCEAN-[A-Z2-9]{5}$/);
  });

  it('resolves the preview status from the typed values', () => {
    expect(resolveCouponPreviewStatus(VALID, 0, NOW)).toBe(CouponStatus.Active);
    expect(resolveCouponPreviewStatus({ ...VALID, startsAt: '2026-12-10' }, 0, NOW)).toBe(
      CouponStatus.Scheduled,
    );
    expect(
      resolveCouponPreviewStatus({ ...VALID, endsAt: '2026-12-03', noEndDate: false }, 0, NOW),
    ).toBe(CouponStatus.Active);
    expect(
      resolveCouponPreviewStatus({ ...VALID, usageLimit: '2', unlimitedUsage: false }, 2, NOW),
    ).toBe(CouponStatus.Exhausted);
  });

  describe('buildCouponSummary', () => {
    it('describes an uncapped percentage coupon without limits', () => {
      const lines = buildCouponSummary(VALID).map((line) => line.text);

      expect(lines).toEqual([
        'Знижка −15% на товари без акції, без обмеження суми',
        COUPONS_EDITOR_TEXTS.SUMMARY_ANY_AMOUNT,
        'Діє одразу, без дати завершення',
        'Загальний ліміт: без обмеження, по 1 на покупця',
        COUPONS_EDITOR_TEXTS.SUMMARY_SINGLE_COUPON,
      ]);
    });

    it('describes a capped, fixed and dated coupon', () => {
      expect(
        buildCouponSummary({ ...VALID, maxDiscountAmount: '500', unlimitedMaxDiscount: false })[0]
          .text,
      ).toBe('Знижка −15% на товари без акції, але не більше 500 ₴');

      const lines = buildCouponSummary({
        ...VALID,
        type: CouponType.Fixed,
        value: '200',
        excludeSaleItems: false,
        minOrderAmount: '1500',
        startsAt: '2026-12-01',
        endsAt: '2026-12-31',
        noEndDate: false,
        usageLimit: '50',
        unlimitedUsage: false,
        unlimitedPerCustomer: true,
      }).map((line) => line.text);

      expect(lines.slice(0, 4)).toEqual([
        'Знижка −200 ₴ на весь кошик',
        'Для замовлень від 1 500 ₴',
        'Діє з 01.12.2026 до 31.12.2026 включно',
        'Загальний ліміт: 50, без ліміту на покупця',
      ]);
    });
  });

  it('resolves the action bar status', () => {
    expect(resolveCouponEditorStatus(true, true, false, false)).toBe('invalid');
    expect(resolveCouponEditorStatus(true, false, true, true)).toBe('dirty');
    expect(resolveCouponEditorStatus(false, false, true, false)).toBe('pristine');
    expect(resolveCouponEditorStatus(false, true, false, true)).toBe('clean');
  });

  describe('applyCouponFormValidators', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    const buildForm = (data: CouponFormData): FieldTree<CouponFormData> => {
      return TestBed.runInInjectionContext(() => form(signal(data), applyCouponFormValidators));
    };

    const messages = (data: CouponFormData): (string | undefined)[] =>
      buildForm(data)()
        .errorSummary()
        .map((error) => error.message);

    it('accepts a valid form', () => {
      expect(buildForm(VALID)().valid()).toBe(true);
    });

    it('requires the code and the value', () => {
      expect(messages({ ...VALID, code: '', value: '' })).toEqual(
        expect.arrayContaining([
          COUPONS_EDITOR_TEXTS.CODE_REQUIRED,
          COUPONS_EDITOR_TEXTS.VALUE_REQUIRED,
        ]),
      );
      expect(messages({ ...VALID, code: 'a b' })).toContain(COUPONS_EDITOR_TEXTS.CODE_INVALID);
    });

    it('validates the value range per type', () => {
      expect(messages({ ...VALID, value: '120' })).toContain(
        COUPONS_EDITOR_TEXTS.VALUE_PERCENT_TOO_HIGH,
      );
      expect(messages({ ...VALID, type: CouponType.Fixed, value: '120' })).toEqual([]);
      expect(messages({ ...VALID, value: '0' })).toContain(COUPONS_EDITOR_TEXTS.AMOUNT_INVALID);
      expect(messages({ ...VALID, type: CouponType.Fixed, value: '100000000' })).toContain(
        COUPONS_EDITOR_TEXTS.AMOUNT_TOO_HIGH,
      );
    });

    it('requires a cap only for a capped percentage', () => {
      expect(messages({ ...VALID, unlimitedMaxDiscount: false })).toContain(
        COUPONS_EDITOR_TEXTS.MAX_DISCOUNT_REQUIRED,
      );
      expect(messages({ ...VALID, unlimitedMaxDiscount: false, maxDiscountAmount: 'x' })).toContain(
        COUPONS_EDITOR_TEXTS.AMOUNT_INVALID,
      );
      expect(messages({ ...VALID, type: CouponType.Fixed, unlimitedMaxDiscount: false })).toEqual(
        [],
      );
    });

    it('validates the optional min order amount', () => {
      expect(messages({ ...VALID, minOrderAmount: '0' })).toEqual([]);
      expect(messages({ ...VALID, minOrderAmount: '1,234' })).toContain(
        COUPONS_EDITOR_TEXTS.AMOUNT_INVALID,
      );
    });

    it('validates the end date', () => {
      expect(messages({ ...VALID, noEndDate: false })).toContain(
        COUPONS_EDITOR_TEXTS.ENDS_AT_REQUIRED,
      );
      expect(
        messages({ ...VALID, noEndDate: false, startsAt: '2026-12-10', endsAt: '2026-12-01' }),
      ).toContain(COUPONS_EDITOR_TEXTS.ENDS_AT_BEFORE_START);
      expect(
        messages({ ...VALID, noEndDate: false, startsAt: '2026-12-10', endsAt: '2026-12-10' }),
      ).toEqual([]);
    });

    it('validates the usage limits unless they are switched off', () => {
      expect(
        messages({ ...VALID, unlimitedUsage: false, usageLimit: '0', usageLimitPerCustomer: '' }),
      ).toEqual([COUPONS_EDITOR_TEXTS.LIMIT_INVALID, COUPONS_EDITOR_TEXTS.LIMIT_INVALID]);
      expect(messages({ ...VALID, usageLimitPerCustomer: '', unlimitedPerCustomer: true })).toEqual(
        [],
      );
    });
  });
});
