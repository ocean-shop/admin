import { ProductSortValue } from '../pages/products/models/product-sort-value.type';
import { UserSortValue } from '../pages/users/models/user-sort-value.type';
import { OrderSortValue } from '../pages/orders/models/order-sort-value.type';
import { QuickOrderTab } from '../pages/quick-orders/models/quick-order-tab.type';
import { CouponTab } from '../pages/coupons/models/coupon-tab.type';
import { ReviewFilters } from '../pages/reviews/models/review-filters.model';
import { ReportGroupBy } from '../pages/reports/models/report-group-by.type';
import { ReportPeriod } from '../pages/reports/models/report-period.model';
import { AiLogFilters } from '../pages/ai-logs/models/ai-log-filters.model';

/** Placeholder key segment for disabled queries that are waiting for a route param. */
export const SHOP_QUERY_MISSING_ID = 'missing-id';

/** `*Scope` keys are prefixes of the list keys and are used to invalidate every page at once. */
export const SHOP_QUERY_KEYS = {
  productsScope: (shopId: string) => ['shop', shopId, 'products'] as const,
  products: (
    shopId: string,
    page: number,
    limit: number,
    sort: ProductSortValue,
    name: string,
    sku: string,
    categoryIds: string[],
  ) => ['shop', shopId, 'products', page, limit, sort, name, sku, ...categoryIds] as const,
  productById: (productId: string) => ['shop', 'products', productId] as const,
  /** Nested under `productById`, so refetching the product refetches its related list too. */
  relatedProducts: (productId: string) => ['shop', 'products', productId, 'related'] as const,
  productsSkuSearch: (shopId: string, sku: string) =>
    ['shop', shopId, 'products', 'search', 'sku', sku] as const,
  categories: (shopId: string) => ['shop', shopId, 'categories'] as const,
  categoryById: (categoryId: string) => ['shop', 'categories', 'detail', categoryId] as const,
  attributesScope: (shopId: string) => ['shop', shopId, 'attributes'] as const,
  attributes: (shopId: string, page: number, limit: number, name: string) =>
    ['shop', shopId, 'attributes', page, limit, name] as const,
  attributesSearch: (shopId: string, name: string) =>
    ['shop', shopId, 'attributes', 'search', name] as const,
  tagsScope: (shopId: string) => ['shop', shopId, 'tags'] as const,
  tags: (shopId: string, page: number, limit: number, name: string) =>
    ['shop', shopId, 'tags', page, limit, name] as const,
  tagsSearch: (shopId: string, name: string) => ['shop', shopId, 'tags', 'search', name] as const,
  ordersScope: (shopId: string) => ['shop', shopId, 'orders'] as const,
  orders: (
    shopId: string,
    page: number,
    limit: number,
    sort: OrderSortValue,
    orderNumber: string,
  ) => ['shop', shopId, 'orders', page, limit, sort, orderNumber] as const,
  orderById: (orderId: string) => ['shop', 'orders', orderId] as const,
  quickOrdersScope: (shopId: string) => ['shop', shopId, 'quick-orders'] as const,
  quickOrders: (shopId: string, page: number, limit: number, tab: QuickOrderTab, search: string) =>
    ['shop', shopId, 'quick-orders', 'list', page, limit, tab, search] as const,
  /** Under `quickOrdersScope`, so a status change refreshes the tab counters too. */
  quickOrderCounts: (shopId: string, search: string) =>
    ['shop', shopId, 'quick-orders', 'counts', search] as const,
  couponsScope: (shopId: string) => ['shop', shopId, 'coupons'] as const,
  coupons: (shopId: string, page: number, limit: number, tab: CouponTab, search: string) =>
    ['shop', shopId, 'coupons', 'list', page, limit, tab, search] as const,
  /** Under `couponsScope`, so any coupon change refreshes the tab counters too. */
  couponCounts: (shopId: string, search: string) =>
    ['shop', shopId, 'coupons', 'counts', search] as const,
  couponById: (couponId: string) => ['shop', 'coupons', couponId] as const,
  reviewsScope: (shopId: string) => ['shop', shopId, 'reviews'] as const,
  reviews: (shopId: string, page: number, limit: number, filters: ReviewFilters) =>
    [
      'shop',
      shopId,
      'reviews',
      page,
      limit,
      filters.status,
      filters.rating,
      filters.sortOrder,
    ] as const,
  users: (
    shopId: string,
    page: number,
    limit: number,
    sort: UserSortValue,
    email: string,
    phoneNumber: string,
  ) => ['shop', shopId, 'users', page, limit, sort, email, phoneNumber] as const,
  userById: (userId: string) => ['shop', 'users', userId] as const,
  statistic: (shopId: string) => ['shop', shopId, 'statistic'] as const,
  settings: (shopId: string) => ['shop', shopId, 'settings'] as const,
  /** Page field schemas: shared by every shop, change only with an API deploy. */
  contentSchemas: () => ['shop', 'content', 'schemas'] as const,
  contentPages: (shopId: string) => ['shop', shopId, 'content'] as const,
  /** Under `contentPages`, so saving a page refreshes the list statuses too. */
  contentPage: (shopId: string, pageKey: string) => ['shop', shopId, 'content', pageKey] as const,
  reportsScope: (shopId: string) => ['shop', shopId, 'reports'] as const,
  revenueReport: (shopId: string, period: ReportPeriod, groupBy: ReportGroupBy) =>
    ['shop', shopId, 'reports', 'revenue', period.from, period.to, groupBy] as const,
  productReport: (shopId: string, period: ReportPeriod, limit: number, deadStockDays: number) =>
    ['shop', shopId, 'reports', 'products', period.from, period.to, limit, deadStockDays] as const,
  customerReport: (shopId: string, period: ReportPeriod) =>
    ['shop', shopId, 'reports', 'customers', period.from, period.to] as const,
  quickOrderReport: (shopId: string, period: ReportPeriod) =>
    ['shop', shopId, 'reports', 'quick-orders', period.from, period.to] as const,
  aiLogs: (shopId: string, page: number, limit: number, filters: AiLogFilters) =>
    ['shop', shopId, 'ai-logs', page, limit, filters.feature, filters.sortOrder] as const,
  /** Key for a query that stays disabled until its id is known. */
  disabled: (scope: string) => ['shop', scope, SHOP_QUERY_MISSING_ID] as const,
};
