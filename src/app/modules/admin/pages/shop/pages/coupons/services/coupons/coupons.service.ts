import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@core/constants/api.constant';
import { CreateCouponPayload, UpdateCouponPayload } from '../../models/coupon-payload.model';
import {
  CouponApiItem,
  CouponListQueryParams,
  CouponListResponse,
} from '../../models/coupon.model';

@Injectable({
  providedIn: 'root',
})
export class CouponsService {
  private readonly http = inject(HttpClient);

  getCoupons(query: CouponListQueryParams): Observable<CouponListResponse> {
    return this.http.get<CouponListResponse>(`${API_URL}/coupons`, {
      withCredentials: true,
      params: {
        page: query.page,
        limit: query.limit,
        shopId: query.shopId,
        ...(query.search ? { search: query.search } : {}),
        ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      },
    });
  }

  getCouponById(id: string): Observable<CouponApiItem> {
    return this.http.get<CouponApiItem>(`${API_URL}/coupons/${id}`, {
      withCredentials: true,
    });
  }

  createCoupon(payload: CreateCouponPayload): Observable<CouponApiItem> {
    return this.http.post<CouponApiItem>(`${API_URL}/coupons`, payload, {
      withCredentials: true,
    });
  }

  updateCoupon(id: string, payload: UpdateCouponPayload): Observable<CouponApiItem> {
    return this.http.patch<CouponApiItem>(`${API_URL}/coupons/${id}`, payload, {
      withCredentials: true,
    });
  }

  deleteCoupon(id: string): Observable<void> {
    return this.http.delete<void>(`${API_URL}/coupons/${id}`, {
      withCredentials: true,
    });
  }
}
