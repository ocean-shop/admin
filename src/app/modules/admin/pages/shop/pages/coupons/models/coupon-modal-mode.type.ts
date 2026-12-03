export const CouponModalModeEnum = {
  /** Unused coupon: plain delete confirmation. */
  Delete: 'delete',
  /** Coupon already used in orders: the API refuses to delete it, offer deactivation instead. */
  Blocked: 'blocked',
} as const;

export type CouponModalMode = (typeof CouponModalModeEnum)[keyof typeof CouponModalModeEnum] | null;
