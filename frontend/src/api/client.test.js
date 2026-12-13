import { ApiError, authApi, notesApi, request, tokenStore } from './client';

function jsonResponse(body, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json; charset=utf-8' },
    json: () => Promise.resolve(body),
  });
}

describe('api client', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  test('sends JSON and the bearer token', async () => {
    tokenStore.set('abc');
    global.fetch.mockReturnValue(jsonResponse({ note: { id: 1 } }, 201));

    const data = await notesApi.create({ title: 'T', content: '<p>x</p>' });

    expect(data.note.id).toBe(1);
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe('/api/notes');
    expect(options.method).toBe('POST');
    expect(options.headers.Authorization).toBe('Bearer abc');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(options.body)).toEqual({ title: 'T', content: '<p>x</p>' });
  });

  test('omits the Authorization header when logged out', async () => {
    global.fetch.mockReturnValue(jsonResponse({ user: {}, token: 't' }));
    await authApi.login({ email: 'a@b.c', password: 'x' });
    expect(global.fetch.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  test('builds the list query string', async () => {
    global.fetch.mockReturnValue(jsonResponse({ notes: [] }));
    await notesApi.list({ search: 'hello world', pinned: true });
    expect(global.fetch.mock.calls[0][0]).toBe('/api/notes?search=hello+world&pinned=1');
  });

  test('throws ApiError with the server message and details', async () => {
    global.fetch.mockReturnValue(
      jsonResponse({ error: { message: 'Validation failed', status: 400, details: [{ field: 'email' }] } }, 400),
    );
    await expect(request('/auth/register', { method: 'POST', body: {} })).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'Validation failed',
      details: [{ field: 'email' }],
    });
  });

  test('returns null for 204 responses', async () => {
    global.fetch.mockReturnValue(Promise.resolve({ ok: true, status: 204, headers: { get: () => null } }));
    expect(await notesApi.remove(3)).toBeNull();
    expect(global.fetch.mock.calls[0][1].method).toBe('DELETE');
  });

  test('ApiError is an Error', () => {
    const err = new ApiError('x', 500);
    expect(err).toBeInstanceOf(Error);
    expect(err.status).toBe(500);
  });
});
