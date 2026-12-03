import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { ToasterService } from '@core/services/toaster/toaster.service';
import { flushQueries } from '@testing/flush-async';
import { provideTestQueryClient } from '@testing/query-client-test.provider';
import { CouponType } from '../coupons/models/coupon-type.enum';
import { CouponApiItem } from '../coupons/models/coupon.model';
import { CouponsService } from '../coupons/services/coupons/coupons.service';
import {
  COUPON_EDITOR_STATUS_VIEWS,
  COUPONS_EDITOR_TEXTS,
} from './constants/coupons-editor.constants';
import { CouponsEditor } from './coupons-editor';

const COUPON: CouponApiItem = {
  id: 'c-1',
  code: 'WINTER15',
  type: 'percentage',
  value: '15.00',
  usedCount: 0,
  isActive: true,
  excludeSaleItems: true,
  usageLimitPerCustomer: 1,
};

describe('CouponsEditor', () => {
  let fixture: ComponentFixture<CouponsEditor>;
  let component: CouponsEditor;
  let element: HTMLElement;
  let mockService: {
    getCouponById: ReturnType<typeof vi.fn>;
    createCoupon: ReturnType<typeof vi.fn>;
    updateCoupon: ReturnType<typeof vi.fn>;
  };
  let mockRouter: { navigate: ReturnType<typeof vi.fn> };
  let mockToaster: { success: ReturnType<typeof vi.fn> };

  const submit = async (): Promise<void> => {
    (component as any).onSubmit(new Event('submit'));
    await flushQueries(fixture);
  };

  const setup = async (params: Record<string, string>): Promise<void> => {
    await TestBed.configureTestingModule({
      imports: [CouponsEditor],
      providers: [
        provideZonelessChangeDetection(),
        ...provideTestQueryClient(),
        { provide: CouponsService, useValue: mockService },
        { provide: Router, useValue: mockRouter },
        { provide: ToasterService, useValue: mockToaster },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(params) },
            paramMap: new BehaviorSubject(convertToParamMap(params)).asObservable(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CouponsEditor);
    component = fixture.componentInstance;
    await flushQueries(fixture);
    element = fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    mockService = {
      getCouponById: vi.fn().mockReturnValue(of(COUPON)),
      createCoupon: vi.fn().mockReturnValue(of({ id: 'c-new' })),
      updateCoupon: vi.fn((id: string, payload: object) => of({ ...COUPON, ...payload })),
    };
    mockRouter = { navigate: vi.fn() };
    mockToaster = { success: vi.fn() };
  });

  describe('create mode', () => {
    beforeEach(async () => {
      await setup({ shopId: 'shop-1' });
    });

    it('renders an empty form with the create title and summary', () => {
      expect(element.textContent).toContain(COUPONS_EDITOR_TEXTS.CREATE_TITLE);
      expect(element.textContent).toContain(COUPONS_EDITOR_TEXTS.SUMMARY_CODE_PLACEHOLDER);
      expect(element.textContent).toContain(COUPON_EDITOR_STATUS_VIEWS.pristine.message);
      expect(mockService.getCouponById).not.toHaveBeenCalled();
    });

    it('does not submit an invalid form and shows the errors', async () => {
      await submit();

      expect(mockService.createCoupon).not.toHaveBeenCalled();
      expect(element.textContent).toContain(COUPONS_EDITOR_TEXTS.CODE_REQUIRED);
      expect(element.textContent).toContain(COUPON_EDITOR_STATUS_VIEWS.invalid.message);
    });

    it('generates a code, switches the type and creates the coupon', async () => {
      (component as any).onGenerateCode();
      (component as any).onTypeChange(CouponType.Fixed);
      (component as any).onTypeChange('unknown');
      (component as any).formModel.update((data: object) => ({ ...data, value: '200' }));
      await fixture.whenStable();

      const code = (component as any).formModel().code as string;
      expect(code).toMatch(/^OCEAN-/);
      expect(element.textContent).toContain(COUPONS_EDITOR_TEXTS.VALUE_FIXED_LABEL);

      await submit();

      expect(mockService.createCoupon).toHaveBeenCalledWith(
        expect.objectContaining({ shopId: 'shop-1', code, type: CouponType.Fixed, value: 200 }),
      );
      expect(mockToaster.success).toHaveBeenCalledWith(COUPONS_EDITOR_TEXTS.CREATE_SUCCESS_TITLE);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/admin/shop', 'shop-1', 'coupons']);
    });

    it('goes back to the list on cancel', () => {
      (component as any).onCancel();

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/admin/shop', 'shop-1', 'coupons']);
    });
  });

  describe('edit mode', () => {
    beforeEach(async () => {
      await setup({ shopId: 'shop-1', couponId: 'c-1' });
    });

    it('loads the coupon into the form', () => {
      expect(mockService.getCouponById).toHaveBeenCalledWith('c-1');
      expect(element.textContent).toContain(COUPONS_EDITOR_TEXTS.EDIT_TITLE);
      expect((component as any).formModel().code).toBe('WINTER15');
      expect(element.textContent).toContain(COUPON_EDITOR_STATUS_VIEWS.clean.message);
    });

    it('does nothing when nothing changed', async () => {
      await submit();

      expect(mockService.updateCoupon).not.toHaveBeenCalled();
    });

    it('sends only the changed fields and keeps the page', async () => {
      (component as any).formModel.update((data: object) => ({ ...data, isActive: false }));
      await fixture.whenStable();
      expect(element.textContent).toContain(COUPON_EDITOR_STATUS_VIEWS.dirty.message);

      await submit();

      expect(mockService.updateCoupon).toHaveBeenCalledWith('c-1', { isActive: false });
      expect(mockToaster.success).toHaveBeenCalledWith(COUPONS_EDITOR_TEXTS.UPDATE_SUCCESS_TITLE);
      expect(mockRouter.navigate).not.toHaveBeenCalled();
      expect((component as any).isDirty()).toBe(false);
    });
  });

  it('shows a load error in edit mode', async () => {
    mockService.getCouponById.mockReturnValue(throwError(() => new Error('fail')));
    await setup({ shopId: 'shop-1', couponId: 'c-1' });

    expect(element.textContent).toContain(COUPONS_EDITOR_TEXTS.LOAD_ERROR_MESSAGE);
  });

  it('warns and ignores actions without a shop id', async () => {
    await setup({});

    expect(element.textContent).toContain(COUPONS_EDITOR_TEXTS.SHOP_ID_REQUIRED_MESSAGE);
    (component as any).onCancel();
    await submit();

    expect(mockRouter.navigate).not.toHaveBeenCalled();
    expect(mockService.createCoupon).not.toHaveBeenCalled();
  });
});
