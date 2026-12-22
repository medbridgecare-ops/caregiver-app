const mockRegister = jest.fn((_id: string) => Promise.resolve({}));
const mockInitialize = jest.fn();
const mockRequestPermission = jest.fn();
const mockGetId = jest.fn();
const mockAdd = jest.fn();
const mockRemove = jest.fn();
const mockNotifAdd = jest.fn();
const mockNotifRemove = jest.fn();

jest.mock('@/api/caregiver', () => ({
  registerPushSubscription: (id: string) => mockRegister(id),
}));
jest.mock('react-native-onesignal', () => ({
  LogLevel: { Warn: 3 },
  OneSignal: {
    Debug: { setLogLevel: jest.fn() },
    initialize: (id: string) => mockInitialize(id),
    Notifications: {
      requestPermission: () => mockRequestPermission(),
      addEventListener: (...a: unknown[]) => mockNotifAdd(...a),
      removeEventListener: (...a: unknown[]) => mockNotifRemove(...a),
    },
    User: {
      pushSubscription: {
        getIdAsync: () => mockGetId(),
        addEventListener: (...a: unknown[]) => mockAdd(...a),
        removeEventListener: (...a: unknown[]) => mockRemove(...a),
      },
    },
  },
}));

const load = (appId?: string, nativeModule: object | null = {}) => {
  jest.resetModules();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  jest.spyOn(require('react-native').TurboModuleRegistry, 'get').mockReturnValue(nativeModule);
  if (appId) process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID = appId;
  else delete process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('../push') as typeof import('../push');
};
const flush = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  jest.clearAllMocks();
});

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

test('reports a push that arrives in the foreground, until stopped', () => {
  mockRequestPermission.mockResolvedValue(false);
  const { startPushSync } = load('app-id');
  const onReceived = jest.fn();
  const stop = startPushSync(onReceived);
  expect(mockNotifAdd).toHaveBeenCalledWith('foregroundWillDisplay', onReceived);
  stop();
  expect(mockNotifRemove).toHaveBeenCalledWith('foregroundWillDisplay', onReceived);
});

test('a tapped push passes its data on', () => {
  mockRequestPermission.mockResolvedValue(false);
  const { startPushSync } = load('app-id');
  const onOpen = jest.fn();
  startPushSync(undefined, onOpen);
  const click = mockNotifAdd.mock.calls.find(([name]) => name === 'click')?.[1];
  click({ notification: { additionalData: { screen: 'leave' } } });
  expect(onOpen).toHaveBeenCalledWith({ screen: 'leave' });
});

test('does not crash or load the package when the native module is missing', () => {
  const mockPackage = jest.fn();
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  const { startPushSync } = load('app-id', null);
  jest.doMock('react-native-onesignal', mockPackage);
  expect(() => startPushSync()()).not.toThrow();
  expect(warn).toHaveBeenCalled();
  expect(mockPackage).not.toHaveBeenCalled();
  expect(mockInitialize).not.toHaveBeenCalled();
  warn.mockRestore();
});
