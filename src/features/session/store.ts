import { create } from 'zustand';
import { configureApi } from '@/api/client';
import { clearSession, loadSession, saveAccessCode, saveSession } from '@/lib/secureStorage';

type Status = 'loading' | 'signedOut' | 'signedIn';

type SessionState = {
  status: Status;
  token: string | null;
  /** Verified code, kept on the phone so the caregiver only types it once. */
  accessCode: string | null;
  bootstrap: () => Promise<void>;
  rememberCode: (accessCode: string) => Promise<void>;
  signIn: (token: string, accessCode: string) => Promise<void>;
  /** On logout or a 401 the code is kept, unless the server refused it (revoked or unknown). */
  signOut: (options?: { forgetCode?: boolean }) => Promise<void>;
};

export const useSession = create<SessionState>((set) => ({
  status: 'loading',
  token: null,
  accessCode: null,
  bootstrap: async () => {
    const { token, accessCode } = await loadSession();
    set({ status: token ? 'signedIn' : 'signedOut', token, accessCode });
  },
  rememberCode: async (accessCode) => {
    await saveAccessCode(accessCode);
    set({ accessCode });
  },
  signIn: async (token, accessCode) => {
    await saveSession(token, accessCode);
    set({ status: 'signedIn', token, accessCode });
  },
  signOut: async ({ forgetCode = false } = {}) => {
    await clearSession(forgetCode);
    set((s) => ({
      status: 'signedOut',
      token: null,
      accessCode: forgetCode ? null : s.accessCode,
    }));
  },
}));

configureApi({
  getToken: () => useSession.getState().token,
  onUnauthenticated: () => {
    void useSession.getState().signOut();
  },
});
