import type { ErrorCode } from '../previewTypes';

export interface MockApiErrorShape {
  __isMockApiError: true;
  status: number;
  code: ErrorCode;
  message?: string;
  fields?: Record<string, string>;
}

export function createMockApiError(
  status: number,
  code: ErrorCode,
  message?: string,
  fields?: Record<string, string>,
): MockApiErrorShape {
  return { __isMockApiError: true, status, code, message, fields };
}

export function isMockApiError(err: unknown): err is MockApiErrorShape {
  return (
    typeof err === 'object' &&
    err !== null &&
    '__isMockApiError' in err &&
    (err as { __isMockApiError?: unknown }).__isMockApiError === true
  );
}
