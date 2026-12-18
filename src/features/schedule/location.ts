import * as Location from 'expo-location';
import type { ClockLocation } from '@/api/shifts';

const FIX_TIMEOUT_MS = 10_000;

/**
 * One fresh foreground fix, or null if there is none to be had. Never throws: a missing
 * location must not stop a caregiver clocking in or out. The last known position is
 * deliberately not used, as it could be the previous patient's address.
 */
export async function currentLocation(): Promise<ClockLocation | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted || !(await Location.hasServicesEnabledAsync())) return null;
    const position = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), FIX_TIMEOUT_MS);
      }),
    ]);
    if (!position) return null;
    const { latitude, longitude, accuracy } = position.coords;
    return { latitude, longitude, ...(accuracy == null ? {} : { accuracy }) };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
