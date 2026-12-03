import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { COUPONS_EDITOR_TEXTS } from '../../constants/coupons-editor.constants';
import { CouponSummary } from './coupon-summary';

describe('CouponSummary', () => {
  let fixture: ComponentFixture<CouponSummary>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CouponSummary],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(CouponSummary);
    fixture.componentRef.setInput('statusLabel', 'Діє');
    fixture.componentRef.setInput('statusTone', 'success');
    fixture.componentRef.setInput('lines', [
      { icon: 'sell', text: 'Знижка −15%' },
      { icon: 'event', text: 'Діє одразу' },
    ]);
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;
  });

  it('renders the placeholder code, status and lines', () => {
    expect(element.querySelector('.coupon-summary-code')?.textContent?.trim()).toBe(
      COUPONS_EDITOR_TEXTS.SUMMARY_CODE_PLACEHOLDER,
    );
    expect(element.textContent).toContain('Діє');
    expect(element.querySelectorAll('.coupon-summary-line')).toHaveLength(2);
    expect(element.textContent).toContain('Знижка −15%');
  });

  it('renders the typed code', async () => {
    fixture.componentRef.setInput('code', 'WINTER15');
    await fixture.whenStable();

    expect(element.querySelector('.coupon-summary-code')?.textContent?.trim()).toBe('WINTER15');
  });
});
