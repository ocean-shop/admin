import {
  countCouponDaysBetween,
  formatCouponDate,
  formatCouponDays,
  formatCouponMoney,
  formatCouponNumber,
  parseCouponAmount,
  parseCouponDate,
} from './coupon-format.helper';

describe('coupon-format helper', () => {
  it('parses NUMERIC strings and numbers, rejecting empty and malformed values', () => {
    expect(parseCouponAmount('15.00')).toBe(15);
    expect(parseCouponAmount(200)).toBe(200);
    expect(parseCouponAmount('')).toBeNull();
    expect(parseCouponAmount(null)).toBeNull();
    expect(parseCouponAmount(undefined)).toBeNull();
    expect(parseCouponAmount('abc')).toBeNull();
  });

  it('parses ISO dates and rejects empty or invalid ones', () => {
    expect(parseCouponDate('2026-12-01T00:00:00.000Z')?.toISOString()).toBe(
      '2026-12-01T00:00:00.000Z',
    );
    expect(parseCouponDate('  ')).toBeNull();
    expect(parseCouponDate(null)).toBeNull();
    expect(parseCouponDate('not a date')).toBeNull();
  });

  it('formats money with grouped thousands, up to 2 decimals and a currency sign', () => {
    expect(formatCouponMoney(1500)).toBe('1 500 ₴');
    expect(formatCouponMoney(99.5)).toBe('99,5 ₴');
    expect(formatCouponNumber(12.5)).toBe('12,5');
  });

  it('formats dates as dd.mm.yyyy', () => {
    expect(formatCouponDate(new Date(2026, 11, 3))).toBe('03.12.2026');
  });

  it('pluralizes days', () => {
    expect(formatCouponDays(1)).toBe('1 день');
    expect(formatCouponDays(3)).toBe('3 дні');
    expect(formatCouponDays(12)).toBe('12 днів');
  });

  it('counts whole days rounding up and never goes below zero', () => {
    const from = new Date(2026, 11, 3, 12);
    expect(countCouponDaysBetween(from, new Date(2026, 11, 5, 0))).toBe(2);
    expect(countCouponDaysBetween(from, new Date(2026, 11, 1))).toBe(0);
  });
});
