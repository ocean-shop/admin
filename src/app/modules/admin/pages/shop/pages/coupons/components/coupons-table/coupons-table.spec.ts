import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { COUPONS_TEXTS } from '../../constants/coupons.constants';
import { CouponStatus } from '../../models/coupon-status.enum';
import { Coupon } from '../../models/coupon.model';
import { CouponsTable } from './coupons-table';

const buildCoupon = (overrides: Partial<Coupon> = {}): Coupon => ({
  id: 'c-1',
  code: 'WINTER15',
  isActive: true,
  usedCount: 3,
  status: CouponStatus.Active,
  statusLabel: 'Діє',
  statusTone: 'success',
  discountLabel: '−15%',
  discountHint: 'не більше 500 ₴',
  minOrderLabel: 'від 1 000 ₴',
  excludeSaleItems: true,
  periodLabel: '01.12.2026 – 31.12.2026',
  periodHint: 'ще 28 днів',
  usageLabel: '3 / 10',
  usagePercent: 30,
  isUsageExhausted: false,
  perCustomerLabel: 'по 1 на покупця',
  ...overrides,
});

describe('CouponsTable', () => {
  let fixture: ComponentFixture<CouponsTable>;
  let element: HTMLElement;

  const setCoupons = async (coupons: Coupon[]): Promise<void> => {
    fixture.componentRef.setInput('coupons', coupons);
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CouponsTable],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(CouponsTable);
    element = fixture.nativeElement as HTMLElement;
    await setCoupons([buildCoupon()]);
  });

  it('renders the row cells', () => {
    const text = element.textContent ?? '';
    expect(text).toContain('WINTER15');
    expect(text).toContain('−15%');
    expect(text).toContain(COUPONS_TEXTS.EXCLUDE_SALE_LABEL);
    expect(text).toContain('ще 28 днів');
    expect(text).toContain('3 / 10');
    expect(element.querySelector<HTMLElement>('.coupons-progress-bar')?.style.width).toBe('30%');
  });

  it('hides the sale note and the usage bar when not relevant', async () => {
    await setCoupons([buildCoupon({ excludeSaleItems: false, usagePercent: null })]);

    expect(element.textContent).not.toContain(COUPONS_TEXTS.EXCLUDE_SALE_LABEL);
    expect(element.querySelector('.coupons-progress')).toBeNull();
  });

  it('shows the loading state', async () => {
    fixture.componentRef.setInput('loading', true);
    await fixture.whenStable();

    expect(element.textContent).toContain(COUPONS_TEXTS.TABLE_LOADING_TEXT);
    expect(element.querySelector('table')).toBeNull();
  });

  it('emits copy, edit and delete', () => {
    const copy = vi.fn();
    const edit = vi.fn();
    const remove = vi.fn();
    fixture.componentInstance.copyCode.subscribe(copy);
    fixture.componentInstance.editCoupon.subscribe(edit);
    fixture.componentInstance.deleteCoupon.subscribe(remove);

    element
      .querySelector<HTMLButtonElement>(
        `[aria-label="${COUPONS_TEXTS.COPY_LABEL_PREFIX} WINTER15"]`,
      )
      ?.click();
    element.querySelector<HTMLButtonElement>('.coupons-code')?.click();
    element.querySelector<HTMLButtonElement>('.coupons-icon-btn-primary')?.click();
    element.querySelector<HTMLButtonElement>('.coupons-icon-btn-danger')?.click();

    expect(copy).toHaveBeenCalledWith('WINTER15');
    expect(edit).toHaveBeenCalledTimes(2);
    expect(edit).toHaveBeenCalledWith('c-1');
    expect(remove).toHaveBeenCalledWith(expect.objectContaining({ id: 'c-1' }));
  });

  it('emits the toggled state, unless another change is pending', async () => {
    const toggled = vi.fn();
    fixture.componentInstance.activeChange.subscribe(toggled);
    const toggle = (): void =>
      element.querySelector<HTMLInputElement>('input[role="switch"]')?.click();

    toggle();
    expect(toggled).toHaveBeenCalledWith({ id: 'c-1', isActive: false });

    fixture.componentRef.setInput('pendingCouponId', 'c-2');
    await fixture.whenStable();
    toggle();
    expect(toggled).toHaveBeenCalledTimes(1);
  });

  it('disables the switch of the pending row', async () => {
    fixture.componentRef.setInput('pendingCouponId', 'c-1');
    await fixture.whenStable();

    expect(element.querySelector<HTMLInputElement>('input[role="switch"]')?.disabled).toBe(true);
  });
});
