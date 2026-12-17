import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  apiClient,
  setAccessToken,
  setUnauthorizedHandler,
} from '@/services/apiClient';
import { getErrorMessage } from '@/utils/getErrorMessage';

describe('ApiClient', () => {
  beforeEach(() => {
    setAccessToken(null);
    setUnauthorizedHandler(null);
  });

  it('attaches Bearer token from memory on outgoing requests', async () => {
    setAccessToken('memory-jwt-123');
    const handlers = (
      apiClient.interceptors.request as unknown as {
        handlers: Array<{ fulfilled: (cfg: { headers: AxiosHeaders }) => { headers: AxiosHeaders } }>;
      }
    ).handlers;

    const result = handlers[0].fulfilled({ headers: new AxiosHeaders() });
    expect(result.headers.get('Authorization')).toBe('Bearer memory-jwt-123');
  });

  it('invokes unauthorized handler on 401 for protected endpoints', async () => {
    const onUnauthorized = vi.fn();
    setAccessToken('expired-jwt');
    setUnauthorizedHandler(onUnauthorized);

    const handlers = (
      apiClient.interceptors.response as unknown as {
        handlers: Array<{ rejected: (err: unknown) => Promise<never> }>;
      }
    ).handlers;

    const err = new AxiosError('Unauthorized', '401', {
      url: '/accounts/me/balance',
      headers: new AxiosHeaders(),
    } as never, undefined, {
      status: 401,
      statusText: 'Unauthorized',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { message: 'Token expired' },
    });

    await expect(handlers[0].rejected(err)).rejects.toThrow();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('formats 403, 429, and network-unavailable errors cleanly', () => {
    const makeErr = (status?: number, msg?: string) =>
      new AxiosError(
        'err',
        'ERR',
        undefined,
        undefined,
        status
          ? {
              status,
              statusText: 'ERR',
              headers: {},
              config: { headers: new AxiosHeaders() },
              data: msg ? { message: msg } : {},
            }
          : undefined
      );

    expect(getErrorMessage(makeErr(403))).toMatch(/permission/i);
    expect(getErrorMessage(makeErr(429))).toMatch(/too many requests/i);
    expect(getErrorMessage(makeErr(undefined))).toMatch(/unable to reach/i);
  });
});
