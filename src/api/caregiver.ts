import { Platform } from 'react-native';
import { api } from './client';

export type Caregiver = {
  id: number;
  name: string;
  email: string;
  phone: string;
  status: 'active' | 'deactivated';
  access_code_status: 'active' | 'revoked' | 'none';
};

/** Codes are 12 characters; case, spaces and dashes are ignored by the server. Normalise for display only. */
export const normaliseCode = (raw: string) =>
  raw
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 12);
export const formatCode = (code: string) => code.match(/.{1,4}/g)?.join('-') ?? '';

const deviceName = () => {
  const model = (Platform.constants as { Model?: string }).Model;
  return `${model ?? Platform.OS} (${Platform.OS})`.slice(0, 100);
};

export const verifyAccessCode = (accessCode: string) =>
  api('/caregiver/access-code/verify', {
    method: 'POST',
    body: { access_code: accessCode },
    anonymous: true,
  });

export const login = (accessCode: string, email: string, password: string) =>
  api<{ token: string; expires_at: string; caregiver: Caregiver }>('/caregiver/auth/login', {
    method: 'POST',
    body: { access_code: accessCode, email, password, device_name: deviceName() },
    anonymous: true,
  });

export const logout = () => api('/caregiver/auth/logout', { method: 'POST' });

export const me = () => api<Caregiver>('/caregiver/auth/me');

export const forgotPassword = (email: string) =>
  api('/caregiver/auth/password/forgot', { method: 'POST', body: { email }, anonymous: true });

/** One subscription per sign-in; sending again replaces it. The server drops it when the sign-in ends. */
export const registerPushSubscription = (subscriptionId: string) =>
  api<{ subscription_id: string; updated_at: string }>('/caregiver/push-subscription', {
    method: 'PUT',
    body: { subscription_id: subscriptionId },
  });

export const removePushSubscription = () =>
  api('/caregiver/push-subscription', { method: 'DELETE' });
