import * as SecureStore from 'expo-secure-store';

// Token and access code live only in the OS keystore/keychain (NFR-3). Never in AsyncStorage or logs.
const TOKEN = 'mb.token';
const CODE = 'mb.accessCode';

export type StoredSession = { token: string; accessCode: string } | null;

export async function loadSession(): Promise<StoredSession> {
  const [token, accessCode] = await Promise.all([
    SecureStore.getItemAsync(TOKEN),
    SecureStore.getItemAsync(CODE),
  ]);
  return token && accessCode ? { token, accessCode } : null;
}

export async function saveSession(token: string, accessCode: string) {
  await Promise.all([
    SecureStore.setItemAsync(TOKEN, token),
    SecureStore.setItemAsync(CODE, accessCode),
  ]);
}

/** Signing out keeps the access code unless `forgetCode` is set: the code is per caregiver, not per sign-in. */
export async function clearSession(forgetCode = false) {
  await SecureStore.deleteItemAsync(TOKEN);
  if (forgetCode) await SecureStore.deleteItemAsync(CODE);
}
