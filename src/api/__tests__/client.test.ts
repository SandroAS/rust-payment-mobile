import { jsonResponse } from '@/test/utils';

import { ApiError, buildUrl, createApiClient } from '../client';
import { createApi } from '../endpoints';

function setup(token: string | null = 'jwt-123') {
  const fetchImpl = jest.fn<Promise<Response>, Parameters<typeof fetch>>();
  const onUnauthorized = jest.fn();
  const client = createApiClient({
    baseUrl: 'http://api.test/api/v1/',
    getToken: () => token,
    onUnauthorized,
    fetchImpl: fetchImpl as unknown as typeof fetch,
  });
  return { client, api: createApi(client), fetchImpl, onUnauthorized };
}

const headersOf = (init: RequestInit | undefined) => (init?.headers ?? {}) as Record<string, string>;

describe('buildUrl', () => {
  it('joins base and path and drops empty query values', () => {
    expect(buildUrl('http://x/api/v1/', '/sales', { page: 2, status: undefined, active: false })).toBe(
      'http://x/api/v1/sales?page=2&active=false',
    );
  });
});

describe('api client', () => {
  it('sends the bearer token on authenticated routes', async () => {
    const { api, fetchImpl } = setup();
    fetchImpl.mockResolvedValue(jsonResponse(200, { data: [], page: 1, per_page: 20, total: 0 }));

    await api.products.list({ page: 1, per_page: 20, active: true });

    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe('http://api.test/api/v1/products?page=1&per_page=20&active=true');
    expect(init?.method).toBe('GET');
    expect(headersOf(init).Authorization).toBe('Bearer jwt-123');
  });

  it('does not send the token to login/register', async () => {
    const { api, fetchImpl } = setup();
    fetchImpl.mockResolvedValue(
      jsonResponse(200, { token: 't', user: { id: '1', name: 'A', email: 'a@a.com', created_at: '' } }),
    );

    await api.auth.login({ email: 'a@a.com', password: 'secret123' });

    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe('http://api.test/api/v1/auth/login');
    expect(headersOf(init).Authorization).toBeUndefined();
    expect(headersOf(init)['Content-Type']).toBe('application/json');
    expect(JSON.parse(init?.body as string)).toEqual({ email: 'a@a.com', password: 'secret123' });
  });

  it('omits Authorization when there is no token', async () => {
    const { api, fetchImpl } = setup(null);
    fetchImpl.mockResolvedValue(jsonResponse(200, { id: 'u' }));
    await api.auth.me();
    expect(headersOf(fetchImpl.mock.calls[0]![1]).Authorization).toBeUndefined();
  });

  it('maps the contract error envelope to ApiError', async () => {
    const { api, fetchImpl } = setup();
    fetchImpl.mockResolvedValue(
      jsonResponse(422, { error: { code: 'validation_error', message: 'price_cents must be > 0' } }),
    );

    const error = await api.products.create({ name: 'x', price_cents: 0 }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 422, code: 'validation_error', message: 'price_cents must be > 0' });
  });

  it('maps invalid_state 409 (e.g. cancel a succeeded intent)', async () => {
    const { api, fetchImpl } = setup();
    fetchImpl.mockResolvedValue(
      jsonResponse(409, { error: { code: 'invalid_state', message: 'intent already succeeded' } }),
    );
    await expect(api.paymentIntents.cancel('pi-1')).rejects.toMatchObject({ status: 409, code: 'invalid_state' });
  });

  it('falls back to the HTTP status when the body is not JSON', async () => {
    const { api, fetchImpl } = setup();
    fetchImpl.mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => {
        throw new SyntaxError('Unexpected token <');
      },
      text: async () => '<html>Bad gateway</html>',
    } as unknown as Response);

    await expect(api.sales.get('s-1')).rejects.toMatchObject({
      status: 502,
      code: 'gateway_error',
      message: 'Request failed with status 502',
    });
  });

  it('wraps network failures as network_error', async () => {
    const { api, fetchImpl } = setup();
    fetchImpl.mockRejectedValue(new TypeError('Network request failed'));
    await expect(api.sales.list()).rejects.toMatchObject({ status: 0, code: 'network_error' });
  });

  it('notifies onUnauthorized on 401 from authenticated routes', async () => {
    const { api, fetchImpl, onUnauthorized } = setup();
    fetchImpl.mockResolvedValue(jsonResponse(401, { error: { code: 'unauthorized', message: 'token expired' } }));

    await expect(api.auth.me()).rejects.toMatchObject({ status: 401, code: 'unauthorized' });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not treat wrong credentials on login as a session expiry', async () => {
    const { api, fetchImpl, onUnauthorized } = setup(null);
    fetchImpl.mockResolvedValue(
      jsonResponse(401, { error: { code: 'unauthorized', message: 'invalid credentials' } }),
    );

    await expect(api.auth.login({ email: 'a@a.com', password: 'nope' })).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('returns undefined on 204 (archive product)', async () => {
    const { api, fetchImpl } = setup();
    fetchImpl.mockResolvedValue(jsonResponse(204));
    await expect(api.products.archive('p-1')).resolves.toBeUndefined();
    expect(fetchImpl.mock.calls[0]![1]?.method).toBe('DELETE');
  });

  it('sends Idempotency-Key when approving a refund request', async () => {
    const { api, fetchImpl } = setup();
    fetchImpl.mockResolvedValue(jsonResponse(200, { refund_request: {}, refund: {} }));

    await api.refundRequests.approve('rr-1', 'key-abc');

    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe('http://api.test/api/v1/refund-requests/rr-1/approve');
    expect(init?.method).toBe('POST');
    expect(headersOf(init)['Idempotency-Key']).toBe('key-abc');
  });

  it('sends the rejection reason in the body', async () => {
    const { api, fetchImpl } = setup();
    fetchImpl.mockResolvedValue(jsonResponse(200, {}));
    await api.refundRequests.reject('rr-1', 'Used product');
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe('http://api.test/api/v1/refund-requests/rr-1/reject');
    expect(JSON.parse(init?.body as string)).toEqual({ reason: 'Used product' });
  });
});
