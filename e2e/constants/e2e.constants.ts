/** Port of the dev server Playwright starts (`ng serve -c local`); 3001 stays free for `npm start`. */
export const E2E_PORT = 4300;
export const E2E_BASE_URL = `http://localhost:${E2E_PORT}`;
export const E2E_VIEWPORT = { width: 1440, height: 900 } as const;

/** API_URL of the `local` configuration (src/environments/environment.local.ts). Every request is mocked. */
export const E2E_API_URL = 'http://localhost:3000';

/** Real API hosts from the other environments: aborted, so a test can never reach them. */
export const E2E_BLOCKED_HOSTS = /^https:\/\/(api\.oceanmarket\.com\.ua|[^/]+\.up\.railway\.app)\//;

/** Where `capture()` writes screenshots. The agent pipeline points it at .agent/run/screenshots. */
export const E2E_SCREENSHOTS_DIR = process.env['E2E_SCREENSHOTS_DIR'] ?? 'test-results/screenshots';

/** localStorage key that makes `authGuard` try a silent refresh (src/app/core/constants/auth.constant.ts). */
export const E2E_SESSION_HINT_KEY = 'auth_session_hint';

/**
 * Console errors that are expected noise, not bugs. Keep this list short: every other console error
 * or uncaught exception fails the test.
 */
export const E2E_IGNORED_CONSOLE_ERRORS: readonly RegExp[] = [
  // The mocked notification stream answers 403 so the app stops reconnecting; Chrome logs that.
  /\/notifications\/stream/,
];

export const E2E_CORS_HEADERS = {
  'access-control-allow-origin': E2E_BASE_URL,
  'access-control-allow-credentials': 'true',
  'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type, accept',
} as const;
