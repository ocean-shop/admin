import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import {
  isPageChangeAllowed,
  resolveTotalItems,
  resolveTotalPages,
} from '@core/helpers/pagination/pagination.helper';
import { injectRouteParam } from '@core/helpers/route-param/route-param.helper';
import { Breadcrumbs } from '@ui/breadcrumbs/breadcrumbs';
import { isDropdownOptionValue } from '@ui/dropdown/helpers/dropdown-option.helper';
import { DropdownOption } from '@ui/dropdown/models/dropdown.type';
import { FilterActions } from '@ui/filter-actions/filter-actions';
import { FilterBar } from '@ui/filter-bar/filter-bar';
import { FilterDropdown } from '@ui/filter-dropdown/filter-dropdown';
import { PageHeader } from '@ui/page-header/page-header';
import { PageLayout } from '@ui/page-layout/page-layout';
import { Pagination } from '@ui/pagination/pagination';
import { StateMessage } from '@ui/state-message/state-message';
import { Table } from '@ui/table/table';
import { SHOP_QUERY_KEYS } from '../../constants/shop-query-keys.constants';
import { buildShopPageBreadcrumbs } from '../../helpers/shop-breadcrumbs/shop-breadcrumbs.helper';
import { SortOrder } from '../../models/sort-order.type';
import {
  AI_LOGS_DEFAULT_FILTERS,
  AI_LOGS_FEATURE_OPTIONS,
  AI_LOGS_ICONS,
  AI_LOGS_PAGE_SIZE,
  AI_LOGS_SORT_OPTIONS,
  AI_LOGS_TABLE_COLUMNS,
  AI_LOGS_TEXTS,
} from './constants/ai-logs.constants';
import {
  areAiLogFiltersEqual,
  buildAiLogFiltersQuery,
  mapAiLog,
} from './helpers/ai-log-mapping/ai-log-mapping.helper';
import { AiLog } from './models/ai-log.model';
import { AiLogFeatureFilter } from './models/ai-log-feature-filter.type';
import { AiLogFilters } from './models/ai-log-filters.model';
import { AiLogsService } from './services/ai-logs/ai-logs.service';

@Component({
  selector: 'app-ai-logs',
  imports: [
    PageLayout,
    PageHeader,
    Breadcrumbs,
    StateMessage,
    FilterBar,
    FilterDropdown,
    FilterActions,
    Table,
    Pagination,
  ],
  templateUrl: './ai-logs.html',
  styleUrl: './ai-logs.scss',
})
export class AiLogs {
  private readonly aiLogsService = inject(AiLogsService);

  protected readonly textData = AI_LOGS_TEXTS;
  protected readonly icons = AI_LOGS_ICONS;
  protected readonly pageSize = AI_LOGS_PAGE_SIZE;
  protected readonly featureOptions = AI_LOGS_FEATURE_OPTIONS;
  protected readonly sortOptions = AI_LOGS_SORT_OPTIONS;
  protected readonly tableColumns = AI_LOGS_TABLE_COLUMNS;

  protected readonly shopId = injectRouteParam('shopId');
  /** Filters picked in the bar; they reach the request only after "Apply". */
  protected readonly draftFilters = signal<AiLogFilters>(AI_LOGS_DEFAULT_FILTERS);
  protected readonly filters = signal<AiLogFilters>(AI_LOGS_DEFAULT_FILTERS);
  protected readonly currentPage = linkedSignal({
    source: () => [this.shopId(), this.filters()],
    computation: () => 1,
  });

  protected readonly breadcrumbItems = computed(() =>
    buildShopPageBreadcrumbs(this.shopId(), AI_LOGS_TEXTS.PAGE_TITLE),
  );

  protected readonly aiLogsQuery = injectQuery(() => {
    const shopId = this.shopId();
    const page = this.currentPage();
    const filters = this.filters();
    return {
      queryKey: shopId
        ? SHOP_QUERY_KEYS.aiLogs(shopId, page, this.pageSize, filters)
        : SHOP_QUERY_KEYS.disabled('ai-logs'),
      enabled: Boolean(shopId),
      queryFn: () =>
        lastValueFrom(
          this.aiLogsService.getAiLogs({
            page,
            limit: this.pageSize,
            shopId: shopId ?? '',
            ...buildAiLogFiltersQuery(filters),
          }),
        ),
    };
  });

  protected readonly isLoading = computed(() => this.aiLogsQuery.isPending());
  protected readonly hasError = computed(() => this.aiLogsQuery.isError());
  protected readonly isShopContextReady = computed(() => Boolean(this.shopId()));
  protected readonly isFilterDisabled = computed(
    () => !this.isShopContextReady() || this.aiLogsQuery.isFetching(),
  );
  protected readonly logs = computed<AiLog[]>(() =>
    (this.aiLogsQuery.data()?.items ?? []).map(mapAiLog),
  );
  protected readonly totalItems = computed(() => resolveTotalItems(this.aiLogsQuery.data()));
  protected readonly totalPages = computed(() => resolveTotalPages(this.aiLogsQuery.data()));

  protected onFeatureSelected(option: DropdownOption): void {
    const value = option.value;
    if (isDropdownOptionValue<AiLogFeatureFilter>(value, this.featureOptions)) {
      this.draftFilters.update((filters) => ({ ...filters, feature: value }));
    }
  }

  protected onSortSelected(option: DropdownOption): void {
    const value = option.value;
    if (isDropdownOptionValue<SortOrder>(value, this.sortOptions)) {
      this.draftFilters.update((filters) => ({ ...filters, sortOrder: value }));
    }
  }

  protected onApplyFilters(): void {
    this.setFilters(this.draftFilters());
  }

  protected onResetFilters(): void {
    this.draftFilters.set(AI_LOGS_DEFAULT_FILTERS);
    this.setFilters(AI_LOGS_DEFAULT_FILTERS);
  }

  protected onPageChange(page: number): void {
    if (isPageChangeAllowed(page, this.currentPage(), this.totalPages())) {
      this.currentPage.set(page);
    }
  }

  private setFilters(next: AiLogFilters): void {
    if (!areAiLogFiltersEqual(next, this.filters())) {
      this.filters.set(next);
    }
  }
}
