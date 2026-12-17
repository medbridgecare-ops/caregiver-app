const mockRegister = jest.fn((_id: string) => Promise.resolve({}));
const mockInitialize = jest.fn();
const mockRequestPermission = jest.fn();
const mockGetId = jest.fn();
const mockAdd = jest.fn();
const mockRemove = jest.fn();

jest.mock('@/api/caregiver', () => ({ registerPushSubscription: (id: string) => mockRegister(id) }));
jest.mock('react-native-onesignal', () => ({
  LogLevel: { Warn: 3 },
  OneSignal: {
    Debug: { setLogLevel: jest.fn() },
    initialize: (id: string) => mockInitialize(id),
    Notifications: { requestPermission: () => mockRequestPermission() },
    User: {
      pushSubscription: {
        getIdAsync: () => mockGetId(),
        addEventListener: (...a: unknown[]) => mockAdd(...a),
        removeEventListener: (...a: unknown[]) => mockRemove(...a),
      },
    },
  },
}));

const load = (appId?: string) => {
  jest.resetModules();
  if (appId) process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID = appId;
  else delete process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('../push') as typeof import('../push');
};
const flush = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => jest.clearAllMocks());

test('does nothing without an App ID', () => {
  const { startPushSync, pushEnabled } = load();
  startPushSync()();
  expect(pushEnabled()).toBe(false);
  expect(mockInitialize).not.toHaveBeenCalled();
});

test('registers the subscription once permission is granted', async () => {
  mockRequestPermission.mockResolvedValue(true);
  mockGetId.mockResolvedValue('sub-1');
  const { startPushSync } = load('app-id');
  const stop = startPushSync();
  await flush();
  expect(mockInitialize).toHaveBeenCalledWith('app-id');
  expect(mockRegister).toHaveBeenCalledWith('sub-1');
  stop();
  expect(mockRemove).toHaveBeenCalled();
});

test('does not register when permission is declined', async () => {
  mockRequestPermission.mockResolvedValue(false);
  const { startPushSync } = load('app-id');
  startPushSync();
  await flush();
  expect(mockRegister).not.toHaveBeenCalled();
});

test('re-registers when the subscription changes', () => {
  mockRequestPermission.mockResolvedValue(false);
  const { startPushSync } = load('app-id');
  startPushSync();
  const onChange = mockAdd.mock.calls[0][1];
  onChange({ current: { id: 'sub-2', optedIn: true } });
  onChange({ current: { id: 'sub-3', optedIn: false } });
  expect(mockRegister).toHaveBeenCalledTimes(1);
  expect(mockRegister).toHaveBeenCalledWith('sub-2');
});
