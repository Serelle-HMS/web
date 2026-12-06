import { type Mock, vi } from 'vitest';
import type { ErrorCode } from '../api/types';

export interface MockApiResponse {
  status?: number;
  body?: unknown;
}

export interface MockApiRequest {
  url: string;
  method: string;
  body: unknown;
}

export type MockApiHandler =
  MockApiResponse | ((request: MockApiRequest) => MockApiResponse | Promise<MockApiResponse>);

export type MockApiRoutes = Record<string, MockApiHandler>;

function extractUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return `${input.pathname}${input.search}`;
  return input.url;
}

function stripQuery(url: string): string {
  const index = url.indexOf('?');
  return index === -1 ? url : url.slice(0, index);
}

function parseJsonBody(rawBody: BodyInit | null | undefined): unknown {
  if (rawBody === undefined || rawBody === null) return undefined;
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody);
    } catch {
      return rawBody;
    }
  }
  return rawBody;
}

export function mockApi(routes: MockApiRoutes): Mock<typeof fetch> {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const url = extractUrl(input);
    const method = (
      init?.method ?? (input instanceof Request ? input.method : 'GET')
    ).toUpperCase();
    const exactKey = `${method} ${url}`;
    const pathKey = `${method} ${stripQuery(url)}`;

    const handler = routes[exactKey] ?? routes[pathKey];
    if (!handler) {
      throw new Error(`mockApi: chưa khai báo phản hồi cho "${method} ${url}"`);
    }

    const parsedBody = parseJsonBody(init?.body);
    const resolved =
      typeof handler === 'function' ? await handler({ url, method, body: parsedBody }) : handler;

    const status = resolved.status ?? 200;
    if (status === 204) {
      return new Response(null, { status: 204 });
    }

    return new Response(JSON.stringify(resolved.body ?? null), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export function apiError(
  status: number,
  code: ErrorCode,
  message?: string,
  fields?: Record<string, string>,
): MockApiResponse {
  const error: {
    code: ErrorCode;
    message?: string;
    fields?: Record<string, string>;
  } = { code };

  if (message !== undefined) {
    error.message = message;
  }
  if (fields !== undefined) {
    error.fields = fields;
  }

  return { status, body: { error } };
}

export function requestBodies<T = unknown>(fetchMock: Mock<typeof fetch>, routeKey: string): T[] {
  const spaceIndex = routeKey.indexOf(' ');
  const expectedMethod = routeKey.slice(0, spaceIndex).toUpperCase();
  const expectedUrl = routeKey.slice(spaceIndex + 1);
  const hasQuery = expectedUrl.includes('?');

  const bodies: T[] = [];
  for (const [input, init] of fetchMock.mock.calls) {
    const url = extractUrl(input);
    const method = (
      init?.method ?? (input instanceof Request ? input.method : 'GET')
    ).toUpperCase();
    const urlMatches = hasQuery ? url === expectedUrl : stripQuery(url) === expectedUrl;
    if (method === expectedMethod && urlMatches) {
      bodies.push(parseJsonBody(init?.body) as T);
    }
  }
  return bodies;
}
