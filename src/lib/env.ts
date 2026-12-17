const apiUrl = process.env.EXPO_PUBLIC_API_URL;

const oneSignalAppId = process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID;

export const env = {
  /** Public by design (it ships in the app). Push stays off when unset. */
  oneSignalAppId: oneSignalAppId?.trim() || null,
  // No trailing slash. Set in .env.local (see .env.example); never put secrets in EXPO_PUBLIC_ values.
  apiUrl: (apiUrl ?? 'http://10.0.2.2:8000/api/v1').replace(/\/+$/, ''),
};
