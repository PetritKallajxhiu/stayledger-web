import { HttpErrorResponse, HttpParams } from '@angular/common/http';
import {
  API_BASE_PATH,
  ERROR_CODES,
  type ErrorCode,
  type FieldError,
  type ProblemDetails,
} from '@stayledger/contracts';

/** Absolute path of an API endpoint, e.g. `apiUrl('/auth/session')` → `/api/v1/auth/session`. */
export function apiUrl(path: string): string {
  return `${API_BASE_PATH}${path}`;
}

/** Path under the active organization, e.g. `orgUrl(id, '/properties')`. */
export function orgUrl(orgId: string, path = ''): string {
  return apiUrl(`/orgs/${encodeURIComponent(orgId)}${path}`);
}

/**
 * Serialises a query object into HttpParams. `null`, `undefined` and empty
 * strings are dropped; arrays are sent comma-separated.
 */
export function toParams(query: object = {}): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === '') continue;
    if (Array.isArray(value)) {
      if (value.length) params = params.set(key, value.join(','));
      continue;
    }
    params = params.set(key, String(value));
  }
  return params;
}

/** Normalised error for every failed API call. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly fieldErrors: FieldError[] = [],
    readonly problem: ProblemDetails | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** Message for a specific form field, if the API rejected it. */
  fieldError(field: string): string | null {
    return this.fieldErrors.find((e) => e.field === field)?.message ?? null;
  }
}

function isProblem(body: unknown): body is ProblemDetails {
  return (
    typeof body === 'object' &&
    body !== null &&
    'status' in body &&
    'code' in body &&
    (ERROR_CODES as readonly string[]).includes(String((body as { code: unknown }).code))
  );
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof HttpErrorResponse) {
    if (isProblem(error.error)) {
      const problem = error.error;
      return new ApiError(
        problem.status,
        problem.code,
        problem.detail ?? problem.title,
        problem.errors ?? [],
        problem,
      );
    }
    if (error.status === 0) {
      return new ApiError(
        0,
        'internal_error',
        'Cannot reach the server. Check your connection and try again.',
      );
    }
    return new ApiError(error.status, 'internal_error', 'Something went wrong. Please try again.');
  }
  return new ApiError(0, 'internal_error', 'Something went wrong. Please try again.');
}
