import axios from 'axios';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fieldErrors?: Record<string, string>;
  public readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors?: Record<string, string>,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.details = details;
  }
}

type UnauthorizedHandler = (code: string) => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

const SESSION_EXPIRED_CODES = new Set(['ACCOUNT_INACTIVE', 'SESSION_INVALID', 'UNAUTHORIZED']);

export const http = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status ?? 0;
      const data = error.response?.data as
        | {
            code?: string;
            message?: string;
            fieldErrors?: Record<string, string>;
            details?: Record<string, unknown>;
          }
        | undefined;
      const message =
        data?.message ||
        (status === 0
          ? 'Unable to reach the server. Please check your connection and try again.'
          : 'The request could not be completed.');
      const code = data?.code || (status === 0 ? 'NETWORK_ERROR' : 'HTTP_ERROR');
      const reqUrl = error.config?.url ?? '';
      if (
        status === 401 &&
        SESSION_EXPIRED_CODES.has(code) &&
        !reqUrl.includes('/auth/login') &&
        !reqUrl.includes('/auth/me')
      ) {
        unauthorizedHandler?.(code);
      }
      return Promise.reject(new ApiError(status, code, message, data?.fieldErrors, data?.details));
    }
    return Promise.reject(new ApiError(0, 'UNKNOWN_ERROR', 'An unexpected error occurred.'));
  }
);

export function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err instanceof Error) return new ApiError(0, 'UNKNOWN_ERROR', err.message);
  return new ApiError(0, 'UNKNOWN_ERROR', 'An unexpected error occurred.');
}
