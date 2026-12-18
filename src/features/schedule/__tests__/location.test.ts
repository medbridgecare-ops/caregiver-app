import * as Location from 'expo-location';
import { currentLocation } from '../location';

jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));
const mock = jest.mocked(Location);
const permission = (granted: boolean) =>
  mock.requestForegroundPermissionsAsync.mockResolvedValue({
    granted,
  } as Location.LocationPermissionResponse);

beforeEach(() => {
  jest.resetAllMocks();
  permission(true);
  mock.hasServicesEnabledAsync.mockResolvedValue(true);
});
afterEach(() => jest.useRealTimers());

test('returns coordinates and accuracy', async () => {
  mock.getCurrentPositionAsync.mockResolvedValue({
    coords: { latitude: 51.5, longitude: -0.12, accuracy: 8 },
  } as Location.LocationObject);
  await expect(currentLocation()).resolves.toEqual({
    latitude: 51.5,
    longitude: -0.12,
    accuracy: 8,
  });
});

test('null when permission is denied, without reading the position', async () => {
  permission(false);
  await expect(currentLocation()).resolves.toBeNull();
  expect(mock.getCurrentPositionAsync).not.toHaveBeenCalled();
});

test('null when location services are off', async () => {
  mock.hasServicesEnabledAsync.mockResolvedValue(false);
  await expect(currentLocation()).resolves.toBeNull();
});

test('null when the phone cannot get a fix', async () => {
  mock.getCurrentPositionAsync.mockRejectedValue(new Error('unavailable'));
  await expect(currentLocation()).resolves.toBeNull();
});

test('gives up after 10 seconds', async () => {
  jest.useFakeTimers();
  mock.getCurrentPositionAsync.mockReturnValue(new Promise(() => {}));
  const result = currentLocation();
  await jest.advanceTimersByTimeAsync(10_000);
  await expect(result).resolves.toBeNull();
});
