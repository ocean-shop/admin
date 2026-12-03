import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@core/constants/api.constant';
import { CouponType } from '../../models/coupon-type.enum';
import { CreateCouponPayload } from '../../models/coupon-payload.model';
import { CouponsService } from './coupons.service';

describe('CouponsService', () => {
  let service: CouponsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(CouponsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('requests the list with required params only', () => {
    service.getCoupons({ page: 2, limit: 20, shopId: 'shop-1' }).subscribe();

    const req = httpMock.expectOne((request) => request.url === `${API_URL}/coupons`);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('20');
    expect(req.request.params.get('shopId')).toBe('shop-1');
    expect(req.request.params.has('search')).toBe(false);
    expect(req.request.params.has('isActive')).toBe(false);
    req.flush({ items: [], total: 0, page: 2, limit: 20, totalPages: 1 });
  });

  it('adds search and isActive=false when given', () => {
    service
      .getCoupons({ page: 1, limit: 1, shopId: 'shop-1', search: 'WIN', isActive: false })
      .subscribe();

    const req = httpMock.expectOne((request) => request.url === `${API_URL}/coupons`);
    expect(req.request.params.get('search')).toBe('WIN');
    expect(req.request.params.get('isActive')).toBe('false');
    req.flush({ items: [], total: 0, page: 1, limit: 1, totalPages: 1 });
  });

  it('gets a coupon by id', () => {
    service.getCouponById('c-1').subscribe();

    const req = httpMock.expectOne(`${API_URL}/coupons/c-1`);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    req.flush({ id: 'c-1' });
  });

  it('creates a coupon', () => {
    const payload: CreateCouponPayload = {
      shopId: 'shop-1',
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
    };
    service.createCoupon(payload).subscribe();

    const req = httpMock.expectOne(`${API_URL}/coupons`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    expect(req.request.withCredentials).toBe(true);
    req.flush({ id: 'c-1' });
  });

  it('patches a coupon', () => {
    service.updateCoupon('c-1', { isActive: false }).subscribe();

    const req = httpMock.expectOne(`${API_URL}/coupons/c-1`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ isActive: false });
    expect(req.request.withCredentials).toBe(true);
    req.flush({ id: 'c-1' });
  });

  it('deletes a coupon', () => {
    service.deleteCoupon('c-1').subscribe();

    const req = httpMock.expectOne(`${API_URL}/coupons/c-1`);
    expect(req.request.method).toBe('DELETE');
    expect(req.request.withCredentials).toBe(true);
    req.flush({ message: 'ok' });
  });
});
