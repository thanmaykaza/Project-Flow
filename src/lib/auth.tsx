import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

/* Shared read-only demo account powering the "Continue as Guest" button.
   It's a throwaway account with only seeded demo data — safe to ship. */
const GUEST_EMAIL = 'demo@projectflow.app';
const GUEST_PASSWORD = 'Demo-ProjectFlow-2027';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface AuthContextType {
  isLoaded: boolean;
  isSignedIn: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    email: string,
    password: string,
    meta?: { name?: string }
  ) => Promise<{ error?: string; requireEmailVerification?: boolean }>;
  signInAsGuest: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

interface UserContextType {
  user: {
    id: string;
    email: string;
    profile: { name: string | null };
  } | null;
}

/* ------------------------------------------------------------------ */
/*  Contexts                                                           */
/* ------------------------------------------------------------------ */

const AuthContext = createContext<AuthContextType>({
  isLoaded: false,
  isSignedIn: false,
  signIn: async () => ({}),
  signUp: async () => ({}),
  signInAsGuest: async () => ({}),
  signOut: async () => {},
});

const UserContext = createContext<UserContextType>({ user: null });

/* ------------------------------------------------------------------ */
/*  Provider                                                           */
/* ------------------------------------------------------------------ */

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [supaUser, setSupaUser] = useState<User | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setSupaUser(s?.user ?? null);
      setIsLoaded(true);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setSupaUser(s?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return {};
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, meta?: { name?: string }) => {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name: meta?.name ?? '' } },
      });
      if (error) return { error: error.message };
      // Supabase may require email confirmation depending on project settings
      return {};
    },
    []
  );

  const signInAsGuest = useCallback(async () => {
    const { error } = await supabase.auth.signInWithPassword({
      email: GUEST_EMAIL,
      password: GUEST_PASSWORD,
    });
    if (error) return { error: error.message };
    return {};
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const authValue: AuthContextType = {
    isLoaded,
    isSignedIn: !!session,
    signIn,
    signUp,
    signInAsGuest,
    signOut,
  };

  const isGuest = !!supaUser?.is_anonymous || supaUser?.email === GUEST_EMAIL;
  const userValue: UserContextType = {
    user: supaUser
      ? {
          id: supaUser.id,
          email: isGuest ? 'Guest session' : supaUser.email || '',
          profile: {
            name:
              (supaUser.user_metadata?.name as string) ||
              (isGuest ? 'Guest' : null),
          },
        }
      : null,
  };

  return (
    <AuthContext.Provider value={authValue}>
      <UserContext.Provider value={userValue}>{children}</UserContext.Provider>
    </AuthContext.Provider>
  );
}

/* ------------------------------------------------------------------ */
/*  Hooks (same names the components already import)                    */
/* ------------------------------------------------------------------ */

export function useAuth() {
  return useContext(AuthContext);
}

export function useUser() {
  return useContext(UserContext);
}

/* ------------------------------------------------------------------ */
/*  UserButton component                                               */
/* ------------------------------------------------------------------ */

export function UserButton() {
  const { user } = useUser();
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);

  if (!user) return null;

  const initials = user.profile.name
    ? user.profile.name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : user.email.slice(0, 2).toUpperCase();

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-white cursor-pointer border-0"
        style={{ background: 'var(--gradient-brand)' }}
      >
        {initials}
      </button>
      {open && (
        <div className="absolute bottom-full left-0 mb-2 w-48 glass-card p-2 z-50 animate-fade-in-up">
          <p className="px-3 py-1.5 text-xs text-[var(--text-secondary)] truncate">{user.email}</p>
          <button
            onClick={() => {
              signOut();
              setOpen(false);
            }}
            className="w-full text-left px-3 py-1.5 text-sm text-[var(--accent-rose)] hover:bg-white/[0.04] rounded-lg transition-colors"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
