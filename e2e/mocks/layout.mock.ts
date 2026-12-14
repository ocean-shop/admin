import { ApiMock } from '../fixtures/api-mock';

/**
 * Requests the admin shell (header, menu, notifications) makes on every page.
 * Installed for every signed-in test; override any of them in a test when needed.
 */
export const mockLayout = (api: ApiMock): ApiMock =>
  api
    .get('/notifications', { body: { items: [], total: 0, page: 1, limit: 20, totalPages: 0 } })
    .get('/notifications/unread-count', { body: { count: 0 } })
    // 403 makes NotificationStreamService stop instead of reconnecting in a loop.
    .get('/notifications/stream', { status: 403, body: { message: 'E2E: stream disabled' } })
    .post('/user/auth/logout', { body: { message: 'ok' } });
