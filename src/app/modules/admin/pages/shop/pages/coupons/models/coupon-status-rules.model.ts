/** Coupon fields the client-side status is derived from. */
export type CouponStatusRules = {
  isActive: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
};
