import { Component, input } from '@angular/core';
import { Badge } from '@ui/badge/badge';
import { BadgeTone } from '@ui/badge/models/badge-tone.type';
import { SectionCard } from '@ui/section-card/section-card';
import {
  COUPONS_EDITOR_ICONS,
  COUPONS_EDITOR_TEXTS,
} from '../../constants/coupons-editor.constants';
import { CouponSummaryLine } from '../../models/coupon-summary-line.model';

/** Live summary of the coupon being edited: code, current status and its rules in words. */
@Component({
  selector: 'app-coupon-summary',
  imports: [SectionCard, Badge],
  templateUrl: './coupon-summary.html',
  styleUrl: './coupon-summary.scss',
})
export class CouponSummary {
  public readonly code = input<string>('');
  public readonly statusLabel = input.required<string>();
  public readonly statusTone = input<BadgeTone>('neutral');
  public readonly lines = input.required<CouponSummaryLine[]>();

  protected readonly textData = COUPONS_EDITOR_TEXTS;
  protected readonly icons = COUPONS_EDITOR_ICONS;
}
