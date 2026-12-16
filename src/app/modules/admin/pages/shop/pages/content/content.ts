import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { injectRouteParam } from '@core/helpers/route-param/route-param.helper';
import { Badge } from '@ui/badge/badge';
import { Breadcrumbs } from '@ui/breadcrumbs/breadcrumbs';
import { PageHeader } from '@ui/page-header/page-header';
import { PageLayout } from '@ui/page-layout/page-layout';
import { SectionCard } from '@ui/section-card/section-card';
import { StateMessage } from '@ui/state-message/state-message';
import { SHOP_QUERY_KEYS } from '../../constants/shop-query-keys.constants';
import { buildShopPageBreadcrumbs } from '../../helpers/shop-breadcrumbs/shop-breadcrumbs.helper';
import { CONTENT_ICONS, CONTENT_TEXTS } from './constants/content.constants';
import { buildContentPageSections } from './helpers/content-status/content-status.helper';
import { ContentService } from './services/content/content.service';

@Component({
  selector: 'app-content',
  imports: [PageLayout, PageHeader, Breadcrumbs, StateMessage, SectionCard, Badge, RouterLink],
  templateUrl: './content.html',
  styleUrl: './content.scss',
})
export class Content {
  private readonly contentService = inject(ContentService);

  protected readonly textData = CONTENT_TEXTS;
  protected readonly icons = CONTENT_ICONS;

  protected readonly shopId = injectRouteParam('shopId');
  protected readonly breadcrumbItems = computed(() =>
    buildShopPageBreadcrumbs(this.shopId(), CONTENT_TEXTS.PAGE_TITLE),
  );

  protected readonly pagesQuery = injectQuery(() => {
    const shopId = this.shopId();
    return {
      queryKey: shopId ? SHOP_QUERY_KEYS.contentPages(shopId) : SHOP_QUERY_KEYS.disabled('content'),
      enabled: Boolean(shopId),
      queryFn: () => lastValueFrom(this.contentService.getPages(shopId ?? '')),
    };
  });

  protected readonly isShopContextReady = computed(() => Boolean(this.shopId()));
  protected readonly isLoading = computed(
    () => this.isShopContextReady() && this.pagesQuery.isPending(),
  );
  protected readonly hasError = computed(() => this.pagesQuery.isError());
  protected readonly sections = computed(() =>
    buildContentPageSections(this.shopId() ?? '', this.pagesQuery.data() ?? []),
  );
  protected readonly isReady = computed(() => this.sections().length > 0);
}
