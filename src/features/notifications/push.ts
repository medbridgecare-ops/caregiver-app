import { LogLevel, OneSignal } from 'react-native-onesignal';
import { registerPushSubscription } from '@/api/caregiver';
import { env } from '@/lib/env';

let initialised = false;

/** False when no App ID is configured; every function below is then a no-op. */
export const pushEnabled = () => env.oneSignalAppId !== null;

export function initPush() {
  if (initialised || !env.oneSignalAppId) return;
  initialised = true;
  if (__DEV__) OneSignal.Debug.setLogLevel(LogLevel.Warn);
  OneSignal.initialize(env.oneSignalAppId);
}

/**
 * Asks for notification permission (Android 13+ and iOS), then sends this install's subscription ID
 * to the backend. Returns a function that stops listening. Call after sign-in, because the backend
 * ties the subscription to the sign-in and drops it when that ends.
 */
export function startPushSync(): () => void {
  if (!env.oneSignalAppId) return () => {};
  initPush();

  const send = (id: string | null | undefined) => {
    if (!id) return;
    // A failed sync (offline, 401) retries on the next sign-in or subscription change.
    registerPushSubscription(id).catch(() => {});
  };

  const onChange = (event: { current: { id?: string | null; optedIn?: boolean } }) => {
    if (event.current.optedIn) send(event.current.id);
  };
  OneSignal.User.pushSubscription.addEventListener('change', onChange);

  void (async () => {
    // Resolves false if the user declines; they can re-enable it in system settings.
    const granted = await OneSignal.Notifications.requestPermission(true);
    if (granted) send(await OneSignal.User.pushSubscription.getIdAsync());
  })().catch(() => {});

  return () => OneSignal.User.pushSubscription.removeEventListener('change', onChange);
}
