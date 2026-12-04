import { Component, input, output } from '@angular/core';
import { Badge } from '@ui/badge/badge';
import { Switch } from '@ui/switch/switch';
import {
  COUPONS_ACTIVE_SWITCH_ID_PREFIX,
  COUPONS_ICONS,
  COUPONS_TEXTS,
} from '../../constants/coupons.constants';
import { Coupon } from '../../models/coupon.model';
import { ToggleCouponVariables } from '../../models/toggle-coupon-variables.model';

/** Promo codes list with copy, on/off, edit and delete per row; presentational only. */
@Component({
  selector: 'app-coupons-table',
  imports: [Badge, Switch],
  templateUrl: './coupons-table.html',
  styleUrl: './coupons-table.scss',
})
export class CouponsTable {
  public readonly coupons = input.required<Coupon[]>();
  public readonly loading = input<boolean>(false);
  /** Row whose `isActive` change is in flight; its switch is disabled meanwhile. */
  public readonly pendingCouponId = input<string | null>(null);
  public readonly copyCode = output<string>();
  public readonly activeChange = output<ToggleCouponVariables>();
  public readonly editCoupon = output<string>();
  public readonly deleteCoupon = output<Coupon>();

  protected readonly textData = COUPONS_TEXTS;
  protected readonly icons = COUPONS_ICONS;
  protected readonly switchIdPrefix = COUPONS_ACTIVE_SWITCH_ID_PREFIX;

  protected onActiveChange(coupon: Coupon, isActive: boolean): void {
    if (!this.pendingCouponId()) {
      this.activeChange.emit({ id: coupon.id, isActive });
    }
  }
}
