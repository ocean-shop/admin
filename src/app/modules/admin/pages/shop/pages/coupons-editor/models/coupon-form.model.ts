import { CouponType } from '../../coupons/models/coupon-type.enum';

/** Editor form; numbers stay strings while typing, dates are `YYYY-MM-DD`. */
export type CouponFormData = {
  code: string;
  isActive: boolean;
  type: CouponType;
  value: string;
  maxDiscountAmount: string;
  unlimitedMaxDiscount: boolean;
  minOrderAmount: string;
  excludeSaleItems: boolean;
  startsAt: string;
  endsAt: string;
  noEndDate: boolean;
  usageLimit: string;
  unlimitedUsage: boolean;
  usageLimitPerCustomer: string;
  unlimitedPerCustomer: boolean;
};
