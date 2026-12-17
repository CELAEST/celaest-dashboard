import { create } from 'zustand';
import { AuthState, AuthUser, AuthSession, AuthError } from '../lib/types';

interface AuthStore extends AuthState {
  // Actions
  setAuth: (payload: { user: AuthUser | null; session: AuthSession | null }) => void;
  setLoading: (isLoading: boolean) => void;
  setBackendSynced: (isSynced: boolean) => void;
  setError: (error: AuthError | null) => void;
  reset: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  // State
  user: null,
  session: null,
  isAuthenticated: false,
  isLoading: true,
  isBackendSynced: false,
  error: null,

  // Actions
  setAuth: ({ user, session }) => set((state) => {
    // Stabilize session object reference: if the accessToken is identical,
    // keep the existing session object so components using `===` comparison
    // (e.g. useShallow) don't re-render unnecessarily.
    // This prevents spurious re-renders when Supabase fires onAuthStateChange
    // multiple times with the same token (INITIAL_SESSION + SIGNED_IN).
    const stableSession =
      session?.accessToken &&
      state.session?.accessToken === session.accessToken
        ? state.session
        : session;
    return {
      user,
      session: stableSession,
      isAuthenticated: !!session,
      isLoading: false,
    };
  }),

  setLoading: (isLoading) => set({ isLoading }),

  setBackendSynced: (isBackendSynced) => set({ isBackendSynced }),

  setError: (error) => set({ error, isLoading: false }),

  reset: () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('celaest:revoked_orgs');
    }
    set({
      user: null,
      session: null,
      isAuthenticated: false,
      isLoading: false,
      isBackendSynced: false,
      error: null
    });
  },
}));

// Marketplace uses this hint while Supabase restores the cookie session.
// Never merge browser storage into the live authentication state.
const AUTH_HINT_KEY = 'celaest-auth-storage';
if (typeof window !== 'undefined') {
  try {
    const raw = window.localStorage.getItem(AUTH_HINT_KEY);
    if (raw !== null) {
      let hint;
      try {
        hint = JSON.parse(raw, (key, value) => {
          if (/^(session|access_?token|refresh_?token)$/i.test(key)) {
            throw new Error('Legacy session data');
          }
          return value;
        });
      } catch {
        // Malformed legacy entries may still contain credentials.
      }
      if (!hint?.state || typeof hint.state !== 'object') {
        window.localStorage.removeItem(AUTH_HINT_KEY);
      }
    }
  } catch {
    // Storage may be blocked; cookie restoration must still run.
  }

  useAuthStore.subscribe(({ user, isAuthenticated, isLoading }) => {
    if (isLoading) return;
    try {
      window.localStorage.setItem(AUTH_HINT_KEY, JSON.stringify({
        state: { user: user ? { id: user.id } : null, isAuthenticated },
        version: 0,
      }));
    } catch {
      // An unavailable hint must not interrupt login or logout.
    }
  });
}
