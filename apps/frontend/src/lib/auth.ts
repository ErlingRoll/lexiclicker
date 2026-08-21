import { createClient, type Session } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined)
  ?? (import.meta.env.VITE_SUPABASE_URL as string | undefined);
const supabaseAnonKey = (import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string | undefined)
  ?? (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

const rememberSessionKey = 'lexiclicker.remember-session';
const demoPlayerKey = 'lexiclicker.demo-player-id';

const getRememberPreference = (): boolean => (
  window.localStorage.getItem(rememberSessionKey) !== 'false'
);

const sessionStorageAdapter = {
  getItem: (key: string): string | null => (
    getRememberPreference()
      ? window.localStorage.getItem(key)
      : window.sessionStorage.getItem(key)
  ),
  setItem: (key: string, value: string): void => {
    if (getRememberPreference()) {
      window.localStorage.setItem(key, value);
    } else {
      window.sessionStorage.setItem(key, value);
    }
  },
  removeItem: (key: string): void => {
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  },
};

const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      storage: sessionStorageAdapter,
    },
  })
  : null;

export interface PlayerIdentity {
  playerId: string;
  accessToken?: string;
}

export const isSupabaseConfigured = Boolean(supabase);

export const getRememberSession = getRememberPreference;

export const getPlayerIdentity = async (): Promise<PlayerIdentity | null> => {
  if (!supabase) {
    const stored = window.localStorage.getItem(demoPlayerKey);
    const playerId = stored ?? `demo-${crypto.randomUUID()}`;
    window.localStorage.setItem(demoPlayerKey, playerId);
    return { playerId };
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw error;
  }
  return data.session ? toIdentity(data.session) : null;
};

export const signIn = async (
  email: string,
  password: string,
  rememberSession: boolean,
): Promise<PlayerIdentity> => {
  if (!supabase) {
    throw new Error('Supabase authentication is not configured.');
  }

  window.localStorage.setItem(rememberSessionKey, String(rememberSession));
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.session) {
    throw error ?? new Error('Supabase did not return an authenticated session.');
  }
  return toIdentity(data.session);
};

export const signOut = async (): Promise<void> => {
  if (!supabase) {
    return;
  }
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw error;
  }
};

function toIdentity(session: Session): PlayerIdentity {
  return {
    playerId: session.user.id,
    accessToken: session.access_token,
  };
}
