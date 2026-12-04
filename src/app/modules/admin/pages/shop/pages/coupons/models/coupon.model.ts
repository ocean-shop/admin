import { BadgeTone } from '@ui/badge/models/badge-tone.type';
import { PaginatedResponse } from '@core/models/paginated-response.model';
import { CouponStatus } from './coupon-status.enum';
import { CouponType } from './coupon-type.enum';

/** Promo code as `GET /coupons` returns it; NUMERIC columns arrive as strings. */
export type CouponApiItem = {
  id: string;
  shopId?: string | null;
  code?: string | null;
  type?: CouponType | string | null;
  value?: string | number | null;
  minOrderAmount?: string | number | null;
  maxDiscountAmount?: string | number | null;
  startsAt?: string | null;
  endsAt?: string | null;
  usageLimit?: number | null;
  usageLimitPerCustomer?: number | null;
  usedCount?: number | null;
  excludeSaleItems?: boolean | null;
  isActive?: boolean | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type CouponListResponse = PaginatedResponse<CouponApiItem>;

export type CouponListQueryParams = {
  page: number;
  limit: number;
  shopId: string;
  search?: string;
  isActive?: boolean;
};

/** A promo code ready for the table. */
export type Coupon = {
  id: string;
  code: string;
  isActive: boolean;
  usedCount: number;
  status: CouponStatus;
  statusLabel: string;
  statusTone: BadgeTone;
  discountLabel: string;
  discountHint: string;
  minOrderLabel: string;
  excludeSaleItems: boolean;
  periodLabel: string;
  periodHint: string;
  usageLabel: string;
  /** Share of the total limit used, 0–100; `null` without a limit. */
  usagePercent: number | null;
  isUsageExhausted: boolean;
  perCustomerLabel: string;
};
