import * as SecureStore from 'expo-secure-store';

// Token and access code live only in the OS keystore/keychain (NFR-3). Never in AsyncStorage or logs.
const TOKEN = 'mb.token';
const CODE = 'mb.accessCode';

export type StoredSession = { token: string | null; accessCode: string | null };

export async function loadSession(): Promise<StoredSession> {
  const [token, accessCode] = await Promise.all([
    SecureStore.getItemAsync(TOKEN),
    SecureStore.getItemAsync(CODE),
  ]);
  // A token without its code is not usable: the caregiver verifies the code again.
  return { token: accessCode ? token : null, accessCode };
}

export const saveAccessCode = (accessCode: string) => SecureStore.setItemAsync(CODE, accessCode);

export async function saveSession(token: string, accessCode: string) {
  await Promise.all([SecureStore.setItemAsync(TOKEN, token), saveAccessCode(accessCode)]);
}

/** Signing out keeps the access code unless `forgetCode` is set: the code belongs to the caregiver, not the sign-in. */
export async function clearSession(forgetCode = false) {
  await SecureStore.deleteItemAsync(TOKEN);
  if (forgetCode) await SecureStore.deleteItemAsync(CODE);
}
