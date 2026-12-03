import { CouponType } from './coupon-type.enum';

/** Body of `PATCH /coupons/:id`; `null` clears a limit or a date. */
export type CouponPayload = {
  code: string;
  type: CouponType;
  value: number;
  minOrderAmount: number | null;
  maxDiscountAmount: number | null;
  startsAt: string | null;
  endsAt: string | null;
  usageLimit: number | null;
  usageLimitPerCustomer: number | null;
  excludeSaleItems: boolean;
  isActive: boolean;
};

/** Body of `POST /coupons`. */
export type CreateCouponPayload = CouponPayload & {
  shopId: string;
};

export type UpdateCouponPayload = Partial<CouponPayload>;
