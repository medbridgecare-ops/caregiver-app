import { create } from 'zustand';
import { configureApi } from '@/api/client';
import { clearSession, loadSession, saveSession } from '@/lib/secureStorage';

type Status = 'loading' | 'signedOut' | 'signedIn';

type SessionState = {
  status: Status;
  token: string | null;
  accessCode: string | null;
  bootstrap: () => Promise<void>;
  signIn: (token: string, accessCode: string) => Promise<void>;
  /** On a 401 or logout. The code is kept so the caregiver is not asked for it again, unless it was refused. */
  signOut: (options?: { forgetCode?: boolean }) => Promise<void>;
};

export const useSession = create<SessionState>((set) => ({
  status: 'loading',
  token: null,
  accessCode: null,
  bootstrap: async () => {
    const stored = await loadSession();
    set(
      stored
        ? { status: 'signedIn', token: stored.token, accessCode: stored.accessCode }
        : { status: 'signedOut', token: null, accessCode: null },
    );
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
