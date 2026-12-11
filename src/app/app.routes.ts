import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { authGuard } from '@core/guards/auth/auth.guard';
import { guestGuard } from '@core/guards/guest/guest.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    component: Login,
    canActivate: [guestGuard],
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () => import('./modules/admin/layout/layout').then((m) => m.Layout),
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/admin/pages/home/home').then((m) => m.Home),
      },
      {
        path: 'products',
        loadComponent: () => import('./modules/admin/pages/home/home').then((m) => m.Home),
      },
      {
        path: 'admins',
        loadComponent: () => import('./modules/admin/pages/admins/admins').then((m) => m.Admins),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./modules/admin/pages/settings/settings').then((m) => m.Settings),
      },
      {
        path: 'shops',
        loadComponent: () => import('./modules/admin/pages/shops/shops').then((m) => m.Shops),
      },
      {
        path: 'shop/:shopId',
        loadComponent: () =>
          import('./modules/admin/pages/shop/shop-detail').then((m) => m.ShopDetail),
      },
      {
        path: 'shop/:shopId/reports',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/reports/reports').then((m) => m.Reports),
      },
      {
        path: 'shop/:shopId/categories',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/categories/categories').then(
            (m) => m.Categories,
          ),
      },
      {
        path: 'shop/:shopId/tags',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/tags/tags').then((m) => m.Tags),
      },
      {
        path: 'shop/:shopId/attributes',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/attributes/attributes').then(
            (m) => m.Attributes,
          ),
      },
      {
        path: 'shop/:shopId/products',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/products/products').then((m) => m.Products),
      },
      {
        path: 'shop/:shopId/orders',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/orders/orders').then((m) => m.Orders),
      },
      {
        path: 'shop/:shopId/quick-orders',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/quick-orders/quick-orders').then(
            (m) => m.QuickOrders,
          ),
      },
      {
        path: 'shop/:shopId/coupons',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/coupons/coupons').then((m) => m.Coupons),
      },
      {
        path: 'shop/:shopId/coupons/create',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/coupons-editor/coupons-editor').then(
            (m) => m.CouponsEditor,
          ),
      },
      {
        path: 'shop/:shopId/coupons/:couponId/update',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/coupons-editor/coupons-editor').then(
            (m) => m.CouponsEditor,
          ),
      },
      {
        path: 'shop/:shopId/reviews',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/reviews/reviews').then((m) => m.Reviews),
      },
      {
        path: 'shop/:shopId/users',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/users/users').then((m) => m.Users),
      },
      {
        path: 'shop/:shopId/settings',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/shop-settings/shop-settings').then(
            (m) => m.ShopSettings,
          ),
      },
      {
        path: 'shop/:shopId/content',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/content/content').then((m) => m.Content),
      },
      {
        path: 'shop/:shopId/content/:pageKey',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/content/pages/content-editor/content-editor').then(
            (m) => m.ContentEditor,
          ),
      },
      {
        path: 'shop/:shopId/ai-logs',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/ai-logs/ai-logs').then((m) => m.AiLogs),
      },
      {
        path: 'shop/:shopId/orders/:orderId',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/orders-detail/orders-detail').then(
            (m) => m.OrdersDetail,
          ),
      },
      {
        path: 'shop/:shopId/users/:userId',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/users-detail/users-detail').then(
            (m) => m.UsersDetail,
          ),
      },
      {
        path: 'shop/:shopId/products/create',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/products-create/products-create').then(
            (m) => m.ProductsCreate,
          ),
      },
      {
        // After `products/create`, so `create` is not matched as a product id.
        path: 'shop/:shopId/products/:productId',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/products-detail/products-detail').then(
            (m) => m.ProductsDetail,
          ),
      },
      {
        path: 'shop/:shopId/products/:productId/update',
        loadComponent: () =>
          import('./modules/admin/pages/shop/pages/products-update/products-update').then(
            (m) => m.ProductsUpdate,
          ),
      },
      {
        path: 'not-permission',
        loadComponent: () =>
          import('./modules/admin/pages/system/not-permission/not-permission').then(
            (m) => m.NotPermission,
          ),
      },
    ],
  },
];
