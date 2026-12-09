import { ApiError, api, configureApi } from '../client';

const respond = (status: number, body: unknown) =>
  jest.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response);

afterEach(() => jest.restoreAllMocks());

test('returns data and sends the bearer token', async () => {
  configureApi({ getToken: () => 'abc', onUnauthenticated: jest.fn() });
  const spy = respond(200, { status: true, message: 'ok', data: { id: 1 }, meta: null });
  const result = await api<{ id: number }>('/caregiver/auth/me');
  expect(result.data.id).toBe(1);
  expect((spy.mock.calls[0][1] as RequestInit).headers).toMatchObject({
    Authorization: 'Bearer abc',
  });
});

test('keyed errors are readable and anonymous calls do not sign out', async () => {
  const onUnauthenticated = jest.fn();
  configureApi({ getToken: () => 'abc', onUnauthenticated });
  respond(422, {
    status: false,
    message: 'Invalid',
    data: null,
    meta: null,
    errors: { access_code: ['Revoked'] },
  });
  await expect(
    api('/caregiver/auth/login', { method: 'POST', body: {}, anonymous: true }),
  ).rejects.toMatchObject({
    httpStatus: 422,
  });
  expect(onUnauthenticated).not.toHaveBeenCalled();
});

test('401 on an authenticated call signs out', async () => {
  const onUnauthenticated = jest.fn();
  configureApi({ getToken: () => 'abc', onUnauthenticated });
  respond(401, { status: false, message: 'Unauthenticated', data: null, meta: null });
  await expect(api('/caregiver/patients')).rejects.toBeInstanceOf(ApiError);
  expect(onUnauthenticated).toHaveBeenCalledTimes(1);
});

test('a network failure is flagged', async () => {
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network request failed'));
  await expect(api('/x')).rejects.toMatchObject({ isNetwork: true });
});
