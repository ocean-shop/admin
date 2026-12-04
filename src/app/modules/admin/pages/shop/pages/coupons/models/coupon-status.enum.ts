/** Status derived on the client from `isActive`, dates and usage; the API stores only `isActive`. */
export enum CouponStatus {
  Active = 'active',
  Scheduled = 'scheduled',
  Expired = 'expired',
  Exhausted = 'exhausted',
  Disabled = 'disabled',
}
