import { Component, computed, inject, linkedSignal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { Router } from '@angular/router';
import {
  injectMutation,
  injectQuery,
  injectQueryClient,
} from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { APP_ROUTES } from '@core/constants/routes.constants';
import { injectRouteParam } from '@core/helpers/route-param/route-param.helper';
import { ToasterService } from '@core/services/toaster/toaster.service';
import { ActionBar } from '@ui/action-bar/action-bar';
import { Breadcrumbs } from '@ui/breadcrumbs/breadcrumbs';
import { Button } from '@ui/button/button';
import { Checkbox } from '@ui/checkbox/checkbox';
import { Input } from '@ui/input/input';
import { PageHeader } from '@ui/page-header/page-header';
import { PageLayout } from '@ui/page-layout/page-layout';
import { RadioGroup } from '@ui/radio-group/radio-group';
import { SectionCard } from '@ui/section-card/section-card';
import { StateMessage } from '@ui/state-message/state-message';
import { Switch } from '@ui/switch/switch';
import { SHOP_QUERY_KEYS } from '../../constants/shop-query-keys.constants';
import { buildShopSectionPageBreadcrumbs } from '../../helpers/shop-breadcrumbs/shop-breadcrumbs.helper';
import {
  COUPON_STATUS_BADGE_TONES,
  COUPON_STATUS_LABELS,
  COUPONS_SECTION_PATH,
  COUPONS_TEXTS,
} from '../coupons/constants/coupons.constants';
import { CreateCouponPayload } from '../coupons/models/coupon-payload.model';
import { CouponType } from '../coupons/models/coupon-type.enum';
import { CouponsService } from '../coupons/services/coupons/coupons.service';
import { CouponSummary } from './components/coupon-summary/coupon-summary';
import {
  COUPON_EDITOR_STATUS_VIEWS,
  COUPON_FORM_DEFAULT_VALUE,
  COUPON_TYPE_OPTIONS,
  COUPON_TYPE_RADIO_NAME,
  COUPONS_EDITOR_FIELD_IDS,
  COUPONS_EDITOR_ICONS,
  COUPONS_EDITOR_TEXTS,
} from './constants/coupons-editor.constants';
import {
  applyCouponFormValidators,
  buildCouponPayload,
  buildCouponSummary,
  buildCouponUpdatePayload,
  generateCouponCode,
  isCouponFormDirty,
  mapCouponToFormData,
  resolveCouponEditorStatus,
  resolveCouponPreviewStatus,
} from './helpers/coupon-form/coupon-form.helper';
import { CouponSaveVariables } from './models/coupon-save-variables.model';

/** Create (`coupons/create`) and edit (`coupons/:couponId/update`) page of a promo code. */
@Component({
  selector: 'app-coupons-editor',
  imports: [
    PageLayout,
    PageHeader,
    Breadcrumbs,
    StateMessage,
    SectionCard,
    Input,
    Button,
    Switch,
    Checkbox,
    RadioGroup,
    ActionBar,
    CouponSummary,
  ],
  templateUrl: './coupons-editor.html',
  styleUrl: './coupons-editor.scss',
})
export class CouponsEditor {
  private readonly couponsService = inject(CouponsService);
  private readonly toasterService = inject(ToasterService);
  private readonly router = inject(Router);
  private readonly queryClient = injectQueryClient();

  protected readonly textData = COUPONS_EDITOR_TEXTS;
  protected readonly icons = COUPONS_EDITOR_ICONS;
  protected readonly fieldIds = COUPONS_EDITOR_FIELD_IDS;
  protected readonly typeOptions = COUPON_TYPE_OPTIONS;
  protected readonly typeRadioName = COUPON_TYPE_RADIO_NAME;

  protected readonly shopId = injectRouteParam('shopId');
  protected readonly couponId = injectRouteParam('couponId');
  protected readonly isEditMode = computed(() => Boolean(this.couponId()));
  protected readonly pageTitle = computed(() =>
    this.isEditMode() ? COUPONS_EDITOR_TEXTS.EDIT_TITLE : COUPONS_EDITOR_TEXTS.CREATE_TITLE,
  );
  protected readonly pageDescription = computed(() =>
    this.isEditMode()
      ? COUPONS_EDITOR_TEXTS.EDIT_DESCRIPTION
      : COUPONS_EDITOR_TEXTS.CREATE_DESCRIPTION,
  );
  protected readonly submitLabel = computed(() =>
    this.isEditMode() ? COUPONS_EDITOR_TEXTS.SAVE_LABEL : COUPONS_EDITOR_TEXTS.CREATE_LABEL,
  );
  protected readonly breadcrumbItems = computed(() =>
    buildShopSectionPageBreadcrumbs(
      this.shopId(),
      COUPONS_SECTION_PATH,
      COUPONS_TEXTS.PAGE_TITLE,
      this.pageTitle(),
    ),
  );

  protected readonly couponQuery = injectQuery(() => {
    const couponId = this.couponId();
    return {
      queryKey: couponId
        ? SHOP_QUERY_KEYS.couponById(couponId)
        : SHOP_QUERY_KEYS.disabled('coupon'),
      enabled: Boolean(this.shopId() && couponId),
      queryFn: () => lastValueFrom(this.couponsService.getCouponById(couponId ?? '')),
    };
  });

  private readonly createMutation = injectMutation(() => ({
    mutationFn: (payload: CreateCouponPayload) =>
      lastValueFrom(this.couponsService.createCoupon(payload)),
  }));

  private readonly updateMutation = injectMutation(() => ({
    mutationFn: ({ id, payload }: CouponSaveVariables) =>
      lastValueFrom(this.couponsService.updateCoupon(id, payload)),
  }));

  /** Last saved state; the form resets to it whenever the server data changes. */
  private readonly savedData = computed(() => {
    const coupon = this.couponQuery.data();
    return coupon ? mapCouponToFormData(coupon) : { ...COUPON_FORM_DEFAULT_VALUE };
  });
  protected readonly formModel = linkedSignal(() => this.savedData());
  protected readonly couponForm = form(this.formModel, applyCouponFormValidators);

  protected readonly isLoading = computed(
    () => this.isEditMode() && Boolean(this.shopId()) && this.couponQuery.isPending(),
  );
  protected readonly hasError = computed(() => this.couponQuery.isError());
  protected readonly isReady = computed(
    () => Boolean(this.shopId()) && (!this.isEditMode() || Boolean(this.couponQuery.data())),
  );
  protected readonly isSaving = computed(
    () => this.createMutation.isPending() || this.updateMutation.isPending(),
  );
  protected readonly isPercentage = computed(() => this.formModel().type === CouponType.Percentage);
  protected readonly valueLabel = computed(() =>
    this.isPercentage()
      ? COUPONS_EDITOR_TEXTS.VALUE_PERCENT_LABEL
      : COUPONS_EDITOR_TEXTS.VALUE_FIXED_LABEL,
  );
  protected readonly valueHelp = computed(() =>
    this.isPercentage()
      ? COUPONS_EDITOR_TEXTS.VALUE_PERCENT_HELP
      : COUPONS_EDITOR_TEXTS.VALUE_FIXED_HELP,
  );
  protected readonly isDirty = computed(() =>
    isCouponFormDirty(this.formModel(), this.savedData()),
  );
  protected readonly status = computed(
    () =>
      COUPON_EDITOR_STATUS_VIEWS[
        resolveCouponEditorStatus(
          this.couponForm().invalid(),
          this.couponForm().touched(),
          this.isDirty(),
          this.isEditMode(),
        )
      ],
  );
  protected readonly isSubmitDisabled = computed(
    () => !this.isReady() || this.isSaving() || (this.isEditMode() && !this.isDirty()),
  );

  protected readonly summaryCode = computed(() => this.formModel().code.trim().toUpperCase());
  protected readonly summaryLines = computed(() => buildCouponSummary(this.formModel()));
  protected readonly previewStatus = computed(() =>
    resolveCouponPreviewStatus(
      this.formModel(),
      this.couponQuery.data()?.usedCount ?? 0,
      new Date(),
    ),
  );
  protected readonly previewStatusLabel = computed(
    () => COUPON_STATUS_LABELS[this.previewStatus()],
  );
  protected readonly previewStatusTone = computed(
    () => COUPON_STATUS_BADGE_TONES[this.previewStatus()],
  );

  protected onTypeChange(value: string | number | boolean): void {
    const type = Object.values(CouponType).find((option) => option === value);
    if (type) {
      this.formModel.update((data) => ({ ...data, type }));
    }
  }

  protected onGenerateCode(): void {
    this.formModel.update((data) => ({ ...data, code: generateCouponCode() }));
    this.couponForm.code().markAsTouched();
  }

  protected onCancel(): void {
    this.navigateToList();
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.couponForm().markAsTouched();
    if (this.isSubmitDisabled() || this.couponForm().invalid()) {
      return;
    }

    const couponId = this.couponId();
    if (couponId) {
      this.submitUpdate(couponId);
    } else {
      this.submitCreate();
    }
  }

  private submitCreate(): void {
    const shopId = this.shopId();
    if (!shopId) {
      return;
    }

    this.createMutation.mutate(
      { shopId, ...buildCouponPayload(this.formModel()) },
      {
        onSuccess: () => {
          this.toasterService.success(COUPONS_EDITOR_TEXTS.CREATE_SUCCESS_TITLE);
          this.invalidateList(shopId);
          this.navigateToList();
        },
      },
    );
  }

  private submitUpdate(couponId: string): void {
    const shopId = this.shopId();
    const payload = buildCouponUpdatePayload(this.formModel(), this.savedData());
    if (!shopId || Object.keys(payload).length === 0) {
      return;
    }

    this.updateMutation.mutate(
      { id: couponId, payload },
      {
        onSuccess: (coupon) => {
          this.queryClient.setQueryData(SHOP_QUERY_KEYS.couponById(couponId), coupon);
          this.toasterService.success(COUPONS_EDITOR_TEXTS.UPDATE_SUCCESS_TITLE);
          this.invalidateList(shopId);
        },
      },
    );
  }

  private invalidateList(shopId: string): void {
    void this.queryClient.invalidateQueries({ queryKey: SHOP_QUERY_KEYS.couponsScope(shopId) });
  }

  private navigateToList(): void {
    const shopId = this.shopId();
    if (shopId) {
      void this.router.navigate([APP_ROUTES.ADMIN_SHOP, shopId, COUPONS_SECTION_PATH]);
    }
  }
}
