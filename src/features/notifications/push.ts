import { TurboModuleRegistry } from 'react-native';
import type * as OneSignalModule from 'react-native-onesignal';
import { registerPushSubscription } from '@/api/caregiver';
import { env } from '@/lib/env';

let initialised = false;
let sdk: typeof OneSignalModule | null | undefined;

/**
 * The package throws on import when the native module is missing (Expo Go, or a build made before
 * it was installed). Load it lazily so the app still runs, with push off, until it is rebuilt.
 */
function loadSdk() {
  if (sdk === undefined) {
    try {
      // Check first: in dev, Metro reports a throwing module to the red screen instead of letting
      // this catch see it. `get` returns null when the native module is missing; the package's
      // own `getEnforcing` throws.
      if (!TurboModuleRegistry.get('OneSignal')) throw new Error('OneSignal native module missing');
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      sdk = require('react-native-onesignal') as typeof OneSignalModule;
    } catch {
      sdk = null;
      console.warn(
        'OneSignal native module not found: rebuild the development build to enable push.',
      );
    }
  }
  return sdk;
}

/** False when no App ID is configured; every function below is then a no-op. */
export const pushEnabled = () => env.oneSignalAppId !== null;

export function initPush() {
  const lib = loadSdk();
  if (initialised || !env.oneSignalAppId || !lib) return;
  initialised = true;
  if (__DEV__) lib.OneSignal.Debug.setLogLevel(lib.LogLevel.Warn);
  lib.OneSignal.initialize(env.oneSignalAppId);
}

/**
 * Asks for notification permission (Android 13+ and iOS), then sends this install's subscription ID
 * to the backend. Returns a function that stops listening. Call after sign-in, because the backend
 * ties the subscription to the sign-in and drops it when that ends.
 */
export function startPushSync(
  onReceived: () => void = () => {},
  onOpen: (data: unknown) => void = () => {},
): () => void {
  if (!env.oneSignalAppId) return () => {};
  initPush();
  const OneSignal = loadSdk()?.OneSignal;
  if (!OneSignal) return () => {};

  const send = (id: string | null | undefined) => {
    if (!id) return;
    // A failed sync (offline, 401) retries on the next sign-in or subscription change.
    registerPushSubscription(id).catch(() => {});
  };

  const onChange = (event: { current: { id?: string | null; optedIn?: boolean } }) => {
    if (event.current.optedIn) send(event.current.id);
  };
  // The SDK holds a tap that launched the app until this listener is added.
  const onClick = (event: { notification: { additionalData?: unknown } }) =>
    onOpen(event.notification.additionalData);
  OneSignal.User.pushSubscription.addEventListener('change', onChange);
  OneSignal.Notifications.addEventListener('click', onClick);
  // A push that arrives with the app open also means the in-app list has changed.
  OneSignal.Notifications.addEventListener('foregroundWillDisplay', onReceived);

  void (async () => {
    // Resolves false if the user declines; they can re-enable it in system settings.
    const granted = await OneSignal.Notifications.requestPermission(true);
    if (granted) send(await OneSignal.User.pushSubscription.getIdAsync());
  })().catch(() => {});

  return () => {
    OneSignal.User.pushSubscription.removeEventListener('change', onChange);
    OneSignal.Notifications.removeEventListener('click', onClick);
    OneSignal.Notifications.removeEventListener('foregroundWillDisplay', onReceived);
  };
}
