import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  injectMutation,
  injectQuery,
  injectQueryClient,
} from '@tanstack/angular-query-experimental';
import { forkJoin, lastValueFrom } from 'rxjs';
import { APP_ROUTES } from '@core/constants/routes.constants';
import {
  isPageChangeAllowed,
  removePageItem,
  resolveTotalItems,
  resolveTotalPages,
} from '@core/helpers/pagination/pagination.helper';
import { injectRouteParam } from '@core/helpers/route-param/route-param.helper';
import { ToasterService } from '@core/services/toaster/toaster.service';
import { Breadcrumbs } from '@ui/breadcrumbs/breadcrumbs';
import { Button } from '@ui/button/button';
import { ConfirmModal } from '@ui/confirm-modal/confirm-modal';
import { EmptyState } from '@ui/empty-state/empty-state';
import { FilterActions } from '@ui/filter-actions/filter-actions';
import { FilterBar } from '@ui/filter-bar/filter-bar';
import { FilterInput } from '@ui/filter-input/filter-input';
import { Modal } from '@ui/modal/modal';
import { PageHeader } from '@ui/page-header/page-header';
import { PageLayout } from '@ui/page-layout/page-layout';
import { Pagination } from '@ui/pagination/pagination';
import { StateMessage } from '@ui/state-message/state-message';
import { Tabs } from '@ui/tabs/tabs';
import { SHOP_QUERY_KEYS } from '../../constants/shop-query-keys.constants';
import { buildShopPageBreadcrumbs } from '../../helpers/shop-breadcrumbs/shop-breadcrumbs.helper';
import { CouponsTable } from './components/coupons-table/coupons-table';
import {
  COUPONS_COUNT_LIMIT,
  COUPONS_CREATE_PATH,
  COUPONS_DEFAULT_TAB,
  COUPONS_ICONS,
  COUPONS_PAGE_SIZE,
  COUPONS_SEARCH_INPUT_ID,
  COUPONS_SECTION_PATH,
  COUPONS_TABS,
  COUPONS_TEXTS,
  COUPONS_UPDATE_PATH,
} from './constants/coupons.constants';
import {
  applyCouponActiveChange,
  buildCouponCounts,
  buildCouponTabItems,
  mapCoupon,
  normalizeCouponSearch,
  resolveCouponTabFilter,
} from './helpers/coupon-mapping/coupon-mapping.helper';
import { CouponModalMode, CouponModalModeEnum } from './models/coupon-modal-mode.type';
import { CouponTab } from './models/coupon-tab.type';
import { Coupon, CouponListQueryParams, CouponListResponse } from './models/coupon.model';
import { ToggleCouponVariables } from './models/toggle-coupon-variables.model';
import { CouponsService } from './services/coupons/coupons.service';

@Component({
  selector: 'app-coupons',
  imports: [
    PageLayout,
    PageHeader,
    Breadcrumbs,
    Button,
    StateMessage,
    FilterBar,
    FilterInput,
    FilterActions,
    Tabs,
    EmptyState,
    CouponsTable,
    Pagination,
    ConfirmModal,
    Modal,
  ],
  templateUrl: './coupons.html',
  styleUrl: './coupons.scss',
})
export class Coupons {
  private readonly couponsService = inject(CouponsService);
  private readonly toasterService = inject(ToasterService);
  private readonly router = inject(Router);
  private readonly queryClient = injectQueryClient();

  protected readonly textData = COUPONS_TEXTS;
  protected readonly icons = COUPONS_ICONS;
  protected readonly pageSize = COUPONS_PAGE_SIZE;
  protected readonly searchInputId = COUPONS_SEARCH_INPUT_ID;

  protected readonly shopId = injectRouteParam('shopId');
  protected readonly activeTab = linkedSignal<string | null, CouponTab>({
    source: this.shopId,
    computation: () => COUPONS_DEFAULT_TAB,
  });
  protected readonly searchInput = signal('');
  protected readonly searchFilter = signal('');
  protected readonly currentPage = linkedSignal({
    source: () => [this.shopId(), this.activeTab(), this.searchFilter()],
    computation: () => 1,
  });
  protected readonly selectedCoupon = signal<Coupon | null>(null);
  protected readonly modalMode = signal<CouponModalMode>(null);

  protected readonly breadcrumbItems = computed(() =>
    buildShopPageBreadcrumbs(this.shopId(), COUPONS_TEXTS.PAGE_TITLE),
  );

  protected readonly couponsQuery = injectQuery(() => {
    const shopId = this.shopId();
    const page = this.currentPage();
    const tab = this.activeTab();
    const search = this.searchFilter();
    return {
      queryKey: shopId
        ? SHOP_QUERY_KEYS.coupons(shopId, page, this.pageSize, tab, search)
        : SHOP_QUERY_KEYS.disabled('coupons'),
      enabled: Boolean(shopId),
      queryFn: () =>
        lastValueFrom(
          this.couponsService.getCoupons(
            this.buildListQuery(shopId ?? '', page, this.pageSize, tab, search),
          ),
        ),
    };
  });

  /** One `limit=1` request per tab — the API has no counts endpoint, `total` is enough. */
  protected readonly countsQuery = injectQuery(() => {
    const shopId = this.shopId();
    const search = this.searchFilter();
    return {
      queryKey: shopId
        ? SHOP_QUERY_KEYS.couponCounts(shopId, search)
        : SHOP_QUERY_KEYS.disabled('coupon-counts'),
      enabled: Boolean(shopId),
      queryFn: async () =>
        buildCouponCounts(
          COUPONS_TABS,
          await lastValueFrom(
            forkJoin(
              COUPONS_TABS.map(({ value }) =>
                this.couponsService.getCoupons(
                  this.buildListQuery(shopId ?? '', 1, COUPONS_COUNT_LIMIT, value, search),
                ),
              ),
            ),
          ),
        ),
    };
  });

  protected readonly toggleMutation = injectMutation(() => ({
    mutationFn: ({ id, isActive }: ToggleCouponVariables) =>
      lastValueFrom(this.couponsService.updateCoupon(id, { isActive })),
  }));

  protected readonly deleteMutation = injectMutation(() => ({
    mutationFn: (id: string) => lastValueFrom(this.couponsService.deleteCoupon(id)),
  }));

  protected readonly isShopContextReady = computed(() => Boolean(this.shopId()));
  protected readonly isLoading = computed(() => this.couponsQuery.isPending());
  protected readonly hasError = computed(() => this.couponsQuery.isError());
  protected readonly isFilterDisabled = computed(
    () => !this.isShopContextReady() || this.couponsQuery.isFetching(),
  );
  protected readonly tabItems = computed(() =>
    buildCouponTabItems(COUPONS_TABS, this.countsQuery.data()),
  );
  protected readonly coupons = computed(() => {
    const now = new Date();
    return (this.couponsQuery.data()?.items ?? []).map((item) => mapCoupon(item, now));
  });
  protected readonly totalItems = computed(() => resolveTotalItems(this.couponsQuery.data()));
  protected readonly totalPages = computed(() => resolveTotalPages(this.couponsQuery.data()));
  protected readonly isEmpty = computed(
    () => this.isShopContextReady() && !this.isLoading() && this.coupons().length === 0,
  );
  protected readonly pendingCouponId = computed(() =>
    this.toggleMutation.isPending() ? (this.toggleMutation.variables()?.id ?? null) : null,
  );
  protected readonly isActionLoading = computed(
    () => this.toggleMutation.isPending() || this.deleteMutation.isPending(),
  );
  protected readonly isDeleteModalOpen = computed(
    () => this.modalMode() === CouponModalModeEnum.Delete,
  );
  protected readonly isBlockedModalOpen = computed(
    () => this.modalMode() === CouponModalModeEnum.Blocked,
  );
  protected readonly selectedCode = computed(() => this.selectedCoupon()?.code ?? '');
  protected readonly canDeactivateSelected = computed(
    () => this.selectedCoupon()?.isActive ?? false,
  );

  protected onTabSelect(tab: string): void {
    const option = COUPONS_TABS.find(({ value }) => value === tab);
    if (option) {
      this.activeTab.set(option.value);
    }
  }

  protected onApplyFilters(): void {
    this.searchFilter.set(normalizeCouponSearch(this.searchInput()));
  }

  protected onResetFilters(): void {
    this.searchInput.set('');
    this.searchFilter.set('');
  }

  protected onPageChange(page: number): void {
    if (isPageChangeAllowed(page, this.currentPage(), this.totalPages())) {
      this.currentPage.set(page);
    }
  }

  protected onCreate(): void {
    this.navigateToSection(COUPONS_CREATE_PATH);
  }

  protected onEdit(couponId: string): void {
    this.navigateToSection(couponId, COUPONS_UPDATE_PATH);
  }

  protected onCopyCode(code: string): void {
    navigator.clipboard
      .writeText(code)
      .then(() => this.toasterService.success(COUPONS_TEXTS.COPY_SUCCESS_TITLE, code))
      .catch(() =>
        this.toasterService.danger(
          COUPONS_TEXTS.COPY_ERROR_TITLE,
          COUPONS_TEXTS.COPY_ERROR_MESSAGE,
        ),
      );
  }

  protected onActiveChange(variables: ToggleCouponVariables): void {
    const shopId = this.shopId();
    if (!shopId || this.isActionLoading()) {
      return;
    }

    const tab = this.activeTab();
    const listKey = this.currentListKey(shopId);

    this.toggleMutation.mutate(variables, {
      onSuccess: () => {
        this.queryClient.setQueryData<CouponListResponse>(listKey, (response) =>
          applyCouponActiveChange(response, variables.id, variables.isActive, tab),
        );
        this.toasterService.success(
          variables.isActive
            ? COUPONS_TEXTS.ACTIVATE_SUCCESS_TITLE
            : COUPONS_TEXTS.DEACTIVATE_SUCCESS_TITLE,
        );
        this.closeModal();
        this.invalidateCoupons(shopId);
      },
    });
  }

  /** A coupon seen in orders can't be deleted (API 409), so offer deactivation instead. */
  protected onDelete(coupon: Coupon): void {
    this.selectedCoupon.set(coupon);
    this.modalMode.set(
      coupon.usedCount > 0 ? CouponModalModeEnum.Blocked : CouponModalModeEnum.Delete,
    );
  }

  protected onDeactivateSelected(): void {
    const coupon = this.selectedCoupon();
    if (coupon) {
      this.onActiveChange({ id: coupon.id, isActive: false });
    }
  }

  protected onConfirmDelete(): void {
    const coupon = this.selectedCoupon();
    const shopId = this.shopId();
    if (!coupon || !shopId || this.isActionLoading()) {
      return;
    }

    const listKey = this.currentListKey(shopId);

    this.deleteMutation.mutate(coupon.id, {
      onSuccess: () => {
        this.toasterService.success(COUPONS_TEXTS.DELETE_SUCCESS_TITLE, coupon.code);
        this.closeModal();
        this.queryClient.setQueryData<CouponListResponse>(listKey, (response) =>
          removePageItem(response, coupon.id),
        );
        this.currentPage.update((page) => Math.max(1, Math.min(page, this.totalPages())));
        this.invalidateCoupons(shopId);
      },
    });
  }

  protected onCloseModal(): void {
    if (!this.isActionLoading()) {
      this.closeModal();
    }
  }

  private buildListQuery(
    shopId: string,
    page: number,
    limit: number,
    tab: CouponTab,
    search: string,
  ): CouponListQueryParams {
    const isActive = resolveCouponTabFilter(tab);
    return {
      page,
      limit,
      shopId,
      ...(search ? { search } : {}),
      ...(isActive !== undefined ? { isActive } : {}),
    };
  }

  private currentListKey(shopId: string): readonly unknown[] {
    return SHOP_QUERY_KEYS.coupons(
      shopId,
      this.currentPage(),
      this.pageSize,
      this.activeTab(),
      this.searchFilter(),
    );
  }

  private invalidateCoupons(shopId: string): void {
    void this.queryClient.invalidateQueries({ queryKey: SHOP_QUERY_KEYS.couponsScope(shopId) });
  }

  private navigateToSection(...segments: string[]): void {
    const shopId = this.shopId();
    if (shopId) {
      void this.router.navigate([APP_ROUTES.ADMIN_SHOP, shopId, COUPONS_SECTION_PATH, ...segments]);
    }
  }

  private closeModal(): void {
    this.modalMode.set(null);
    this.selectedCoupon.set(null);
  }
}
