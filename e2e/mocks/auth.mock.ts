import { ApiMock } from '../fixtures/api-mock';

export type E2eRole = 'super' | 'admin';

export type E2eUser = {
  id: string;
  email: string | null;
  mobileNumber: string | null;
  role: E2eRole;
};

export const SUPER_ADMIN: E2eUser = {
  id: 'e2e-super-admin',
  email: 'super@e2e.test',
  mobileNumber: null,
  role: 'super',
};

export const SHOP_ADMIN: E2eUser = {
  id: 'e2e-shop-admin',
  email: 'admin@e2e.test',
  mobileNumber: null,
  role: 'admin',
};

const base64Url = (value: object): string =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

/** A well-formed but unsigned JWT: the app never verifies it, the mocked API never checks it. */
export const buildAccessToken = (user: E2eUser): string =>
  [
    base64Url({ alg: 'none', typ: 'JWT' }),
    base64Url({ sub: user.id, role: user.role, exp: 4_102_444_800 }),
    'e2e',
  ].join('.');

/** The silent refresh `authGuard` runs when the session hint is set. */
export const mockSession = (api: ApiMock, user: E2eUser): ApiMock =>
  api.post('/user/auth/refresh', { body: { accessToken: buildAccessToken(user), user } });
