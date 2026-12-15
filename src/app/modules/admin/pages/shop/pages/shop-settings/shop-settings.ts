import { Component, computed, inject, linkedSignal } from '@angular/core';
import { form } from '@angular/forms/signals';
import {
  injectMutation,
  injectQuery,
  injectQueryClient,
} from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { injectRouteParam } from '@core/helpers/route-param/route-param.helper';
import { ToasterService } from '@core/services/toaster/toaster.service';
import { ActionBar } from '@ui/action-bar/action-bar';
import { Breadcrumbs } from '@ui/breadcrumbs/breadcrumbs';
import { Button } from '@ui/button/button';
import { PageHeader } from '@ui/page-header/page-header';
import { PageLayout } from '@ui/page-layout/page-layout';
import { SectionCard } from '@ui/section-card/section-card';
import { StateMessage } from '@ui/state-message/state-message';
import { SHOPS_ALL_PAGE_SIZE } from '../../../shops/constants/shops.constants';
import { SHOPS_QUERY_KEYS } from '../../../shops/constants/shops-query-keys.constants';
import { ShopApiItem } from '../../../shops/models/shop.model';
import { ShopsService } from '../../../shops/services/shops/shops.service';
import { SHOP_QUERY_KEYS } from '../../constants/shop-query-keys.constants';
import { buildShopPageBreadcrumbs } from '../../helpers/shop-breadcrumbs/shop-breadcrumbs.helper';
import { ShopColorContrast } from './components/shop-color-contrast/shop-color-contrast';
import { ShopColorRow } from './components/shop-color-row/shop-color-row';
import { ShopFeatureToggle } from './components/shop-feature-toggle/shop-feature-toggle';
import { ShopLogoField } from './components/shop-logo-field/shop-logo-field';
import { ShopStorefrontPreview } from './components/shop-storefront-preview/shop-storefront-preview';
import {
  SHOP_DEFAULT_COLOR_SCHEME,
  SHOP_FEATURE_OPTIONS,
  SHOP_SETTINGS_ICONS,
  SHOP_SETTINGS_STATUS_VIEWS,
  SHOP_SETTINGS_TEXTS,
} from './constants/shop-settings.constants';
import { buildColorGroupViews } from './helpers/shop-color-view/shop-color-view.helper';
import { findShopLogo, replaceShopInList } from './helpers/shop-logo/shop-logo.helper';
import {
  applyShopSettingsValidators,
  buildShopLogoPayload,
  buildShopSettingsPayload,
  isDefaultColorScheme,
  isShopSettingsDirty,
  mapShopSettingsToFormData,
  resolveEffectiveColors,
  resolveShopSettingsStatus,
} from './helpers/shop-settings-form/shop-settings-form.helper';
import { ShopSettingsSaveResult } from './models/shop-settings-save-result.model';
import { ShopSettingsSaveVariables } from './models/shop-settings-save-variables.model';
import { ShopSettingsService } from './services/shop-settings/shop-settings.service';

@Component({
  selector: 'app-shop-settings',
  imports: [
    PageLayout,
    PageHeader,
    Breadcrumbs,
    StateMessage,
    SectionCard,
    Button,
    ActionBar,
    ShopFeatureToggle,
    ShopLogoField,
    ShopColorRow,
    ShopStorefrontPreview,
    ShopColorContrast,
  ],
  templateUrl: './shop-settings.html',
  styleUrl: './shop-settings.scss',
})
export class ShopSettings {
  private readonly shopSettingsService = inject(ShopSettingsService);
  private readonly shopsService = inject(ShopsService);
  private readonly toasterService = inject(ToasterService);
  private readonly queryClient = injectQueryClient();

  protected readonly textData = SHOP_SETTINGS_TEXTS;
  protected readonly icons = SHOP_SETTINGS_ICONS;
  protected readonly featureOptions = SHOP_FEATURE_OPTIONS;

  protected readonly shopId = injectRouteParam('shopId');
  protected readonly breadcrumbItems = computed(() =>
    buildShopPageBreadcrumbs(this.shopId(), SHOP_SETTINGS_TEXTS.PAGE_TITLE),
  );

  protected readonly settingsQuery = injectQuery(() => {
    const shopId = this.shopId();
    return {
      queryKey: shopId ? SHOP_QUERY_KEYS.settings(shopId) : SHOP_QUERY_KEYS.disabled('settings'),
      enabled: Boolean(shopId),
      queryFn: () => lastValueFrom(this.shopSettingsService.getShopSettings(shopId ?? '')),
    };
  });

  protected readonly shopsQuery = injectQuery(() => ({
    queryKey: SHOPS_QUERY_KEYS.all,
    enabled: Boolean(this.shopId()),
    queryFn: () => lastValueFrom(this.shopsService.getAllShops(SHOPS_ALL_PAGE_SIZE)),
  }));

  /** Settings first, then the shop logo; a failed settings save never sends the logo. */
  protected readonly saveMutation = injectMutation(() => ({
    mutationFn: async ({
      shopId,
      settingsPayload,
      logoPayload,
    }: ShopSettingsSaveVariables): Promise<ShopSettingsSaveResult> => {
      const settings = settingsPayload
        ? await lastValueFrom(this.shopSettingsService.updateShopSettings(shopId, settingsPayload))
        : null;
      const shop = logoPayload
        ? await lastValueFrom(this.shopsService.updateShop(shopId, logoPayload))
        : null;
      return { settings, shop };
    },
  }));

  /** Last saved state; the form resets to it whenever the server data changes. */
  private readonly shopLogo = computed(() =>
    findShopLogo(this.shopsQuery.data(), this.shopId() ?? ''),
  );
  private readonly savedData = computed(() =>
    mapShopSettingsToFormData(this.settingsQuery.data(), this.shopLogo()),
  );
  protected readonly formModel = linkedSignal(() => this.savedData());
  protected readonly settingsForm = form(this.formModel, applyShopSettingsValidators);

  protected readonly isShopContextReady = computed(() => Boolean(this.shopId()));
  protected readonly isLoading = computed(
    () =>
      this.isShopContextReady() && (this.settingsQuery.isPending() || this.shopsQuery.isPending()),
  );
  protected readonly hasError = computed(
    () => this.settingsQuery.isError() || this.shopsQuery.isError(),
  );
  protected readonly isReady = computed(
    () => Boolean(this.settingsQuery.data()) && Boolean(this.shopsQuery.data()),
  );
  protected readonly isSaving = computed(() => this.saveMutation.isPending());

  protected readonly effectiveColors = computed(() =>
    resolveEffectiveColors(this.formModel().colors, this.savedData().colors),
  );
  protected readonly colorGroups = computed(() =>
    buildColorGroupViews(this.formModel().colors, this.savedData().colors),
  );
  protected readonly isColorSchemeDefault = computed(() =>
    isDefaultColorScheme(this.formModel().colors),
  );
  protected readonly isDirty = computed(() =>
    isShopSettingsDirty(this.formModel(), this.savedData()),
  );
  protected readonly isLogoChanged = computed(
    () => this.formModel().logo !== this.savedData().logo,
  );
  protected readonly isInvalid = computed(() => this.settingsForm().invalid());
  protected readonly status = computed(
    () => SHOP_SETTINGS_STATUS_VIEWS[resolveShopSettingsStatus(this.isInvalid(), this.isDirty())],
  );
  protected readonly canSave = computed(
    () => this.isDirty() && !this.isInvalid() && !this.isSaving(),
  );

  protected onResetColors(): void {
    this.formModel.update((data) => ({ ...data, colors: { ...SHOP_DEFAULT_COLOR_SCHEME } }));
  }

  protected onLogoPicked(dataUrl: string): void {
    this.formModel.update((data) => ({ ...data, logo: dataUrl }));
  }

  protected onLogoRemoved(): void {
    this.formModel.update((data) => ({ ...data, logo: this.savedData().logo }));
  }

  protected onDiscard(): void {
    this.formModel.set(this.savedData());
  }

  protected onSave(): void {
    const shopId = this.shopId();
    if (!shopId || !this.canSave()) {
      return;
    }

    const current = this.formModel();
    const saved = this.savedData();
    const settingsPayload = buildShopSettingsPayload(current, saved);
    const variables: ShopSettingsSaveVariables = {
      shopId,
      settingsPayload: Object.keys(settingsPayload).length > 0 ? settingsPayload : null,
      logoPayload: buildShopLogoPayload(current, saved),
    };
    if (!variables.settingsPayload && !variables.logoPayload) {
      return;
    }

    this.saveMutation.mutate(variables, {
      onSuccess: (result) => this.onSaved(shopId, result),
      onError: (_error, sent) => this.onSaveFailed(sent),
    });
  }

  private onSaved(shopId: string, { settings, shop }: ShopSettingsSaveResult): void {
    if (settings) {
      const queryKey = SHOP_QUERY_KEYS.settings(shopId);
      this.queryClient.setQueryData(queryKey, settings);
      void this.queryClient.invalidateQueries({ queryKey });
    }
    if (shop) {
      this.queryClient.setQueryData<ShopApiItem[]>(SHOPS_QUERY_KEYS.all, (list) =>
        replaceShopInList(list, shop),
      );
      void this.queryClient.invalidateQueries({ queryKey: SHOPS_QUERY_KEYS.scope });
    }
    this.toasterService.success(SHOP_SETTINGS_TEXTS.SAVE_SUCCESS_TITLE);
  }

  /** A part may have been saved before the failure; refetching keeps the caches honest. */
  private onSaveFailed({ shopId, settingsPayload, logoPayload }: ShopSettingsSaveVariables): void {
    if (settingsPayload) {
      void this.queryClient.invalidateQueries({ queryKey: SHOP_QUERY_KEYS.settings(shopId) });
    }
    if (logoPayload) {
      void this.queryClient.invalidateQueries({ queryKey: SHOPS_QUERY_KEYS.scope });
    }
  }
}
