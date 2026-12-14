import { ApiMock } from '../fixtures/api-mock';
import { E2eUser } from './auth.mock';

export const E2E_SHOPS = [
  { id: 'shop-ocean', name: 'Ocean Breeze', description: 'Основний магазин', url: 'ocean.test' },
  { id: 'shop-coral', name: 'Coral Market', description: 'Другий магазин', url: 'coral.test' },
] as const;

const monthly = (counts: number[]): object[] =>
  counts.map((count, index) => ({
    year: 2026,
    month: `2026-${String(index + 1).padStart(2, '0')}`,
    monthNumber: index + 1,
    count,
  }));

export const E2E_SHOP_STATISTIC = {
  orders: monthly([4, 8, 15, 16, 23, 42]),
  products: monthly([10, 12, 12, 14, 20, 25]),
  users: monthly([1, 3, 5, 8, 13, 21]),
};

/** GET /user/admins/:id for the signed-in user, with the shops assigned to them. */
export const mockAdminProfile = (
  api: ApiMock,
  user: E2eUser,
  shops: readonly object[] = E2E_SHOPS,
): ApiMock =>
  api.get(`/user/admins/${user.id}`, {
    body: { id: user.id, email: user.email, role: { name: user.role }, shops },
  });

export const mockShopStatistic = (api: ApiMock, statistic: object = E2E_SHOP_STATISTIC): ApiMock =>
  api.get('/statistic/shop', { body: statistic });
