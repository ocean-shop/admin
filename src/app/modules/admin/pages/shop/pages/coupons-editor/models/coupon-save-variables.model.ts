import { UpdateCouponPayload } from '../../coupons/models/coupon-payload.model';

export type CouponSaveVariables = {
  id: string;
  payload: UpdateCouponPayload;
};
