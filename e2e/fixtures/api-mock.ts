import { Page, Request, Route } from '@playwright/test';
import { E2E_API_URL, E2E_BLOCKED_HOSTS, E2E_CORS_HEADERS } from '../constants/e2e.constants';

export type MockMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type MockReply = {
  status?: number;
  body?: unknown;
  /** Delay before answering, e.g. to capture a loading state. */
  delayMs?: number;
};

export type MockContext = {
  request: Request;
  /** Values of `:name` segments of the registered path. */
  params: Record<string, string>;
  query: URLSearchParams;
  /** Parsed JSON body, or null. */
  body: unknown;
};

export type MockHandler = MockReply | ((context: MockContext) => MockReply | Promise<MockReply>);

export type RecordedCall = {
  method: string;
  path: string;
  query: URLSearchParams;
  body: unknown;
};

type MockRoute = {
  method: MockMethod;
  pattern: RegExp;
  paramNames: string[];
  handler: MockHandler;
};

const toPattern = (path: string): { pattern: RegExp; paramNames: string[] } => {
  const paramNames: string[] = [];
  const source = path
    .split('/')
    .map((segment) => {
      if (segment.startsWith(':')) {
        paramNames.push(segment.slice(1));
        return '([^/]+)';
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return { pattern: new RegExp(`^${source.replace(/\/$/, '')}/?$`), paramNames };
};

const parseBody = (request: Request): unknown => {
  const raw = request.postData();
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

/**
 * Answers every request to the API from registered mocks.
 *
 * - Paths are relative to API_URL and may contain `:params`: `api.get('/catalog/shops/:id', …)`.
 * - The most recent registration wins, so a test can override a default mock.
 * - A request without a mock gets 501 and is recorded in `unmocked`: the test fails and lists it.
 * - Every answered request is recorded in `calls`, to assert what the UI sent.
 */
export class ApiMock {
  readonly calls: RecordedCall[] = [];
  readonly unmocked: string[] = [];
  private readonly routes: MockRoute[] = [];

  on(method: MockMethod, path: string, handler: MockHandler): this {
    this.routes.unshift({ method, handler, ...toPattern(path) });
    return this;
  }

  get(path: string, handler: MockHandler): this {
    return this.on('GET', path, handler);
  }

  post(path: string, handler: MockHandler): this {
    return this.on('POST', path, handler);
  }

  put(path: string, handler: MockHandler): this {
    return this.on('PUT', path, handler);
  }

  patch(path: string, handler: MockHandler): this {
    return this.on('PATCH', path, handler);
  }

  delete(path: string, handler: MockHandler): this {
    return this.on('DELETE', path, handler);
  }

  /** Calls made to `path` (exact, relative to API_URL), optionally of one method. */
  callsTo(path: string, method?: MockMethod): RecordedCall[] {
    return this.calls.filter(
      (call) => call.path === path && (method === undefined || call.method === method),
    );
  }

  async install(page: Page): Promise<void> {
    await page.route(E2E_BLOCKED_HOSTS, (route) => route.abort('blockedbyclient'));
    await page.route(`${E2E_API_URL}/**`, (route) => this.handle(route));
  }

  private async handle(route: Route): Promise<void> {
    const request = route.request();
    const method = request.method();

    if (method === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: E2E_CORS_HEADERS });
      return;
    }

    const url = new URL(request.url());
    const path = url.pathname;
    const body = parseBody(request);
    const match = this.match(method, path);

    if (!match) {
      this.unmocked.push(`${method} ${path}${url.search}`);
      await this.reply(route, {
        status: 501,
        body: { message: `E2E: no mock for ${method} ${path}` },
      });
      return;
    }

    this.calls.push({ method, path, query: url.searchParams, body });
    const handler = match.route.handler;
    const reply =
      typeof handler === 'function'
        ? await handler({ request, params: match.params, query: url.searchParams, body })
        : handler;
    await this.reply(route, reply);
  }

  private match(
    method: string,
    path: string,
  ): { route: MockRoute; params: Record<string, string> } | null {
    for (const route of this.routes) {
      if (route.method !== method) {
        continue;
      }
      const result = route.pattern.exec(path);
      if (result) {
        const params = Object.fromEntries(
          route.paramNames.map((name, index) => [name, decodeURIComponent(result[index + 1])]),
        );
        return { route, params };
      }
    }
    return null;
  }

  private async reply(route: Route, reply: MockReply): Promise<void> {
    if (reply.delayMs) {
      await new Promise((resolve) => setTimeout(resolve, reply.delayMs));
    }
    const status = reply.status ?? 200;
    const hasBody = reply.body !== undefined && status !== 204;
    await route.fulfill({
      status,
      headers: { ...E2E_CORS_HEADERS, ...(hasBody ? { 'content-type': 'application/json' } : {}) },
      body: hasBody ? JSON.stringify(reply.body) : '',
    });
  }
}
