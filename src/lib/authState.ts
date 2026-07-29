import { supabase } from './supabase';

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string;
  photoURL: string | null;
}

function normalize(supaUser: any): AppUser | null {
  if (!supaUser) return null;
  return {
    uid: supaUser.id,
    email: supaUser.email ?? null,
    displayName:
      supaUser.user_metadata?.display_name ?? supaUser.email?.split('@')[0] ?? 'Aventureiro',
    photoURL: supaUser.user_metadata?.photo_url ?? supaUser.user_metadata?.avatar_url ?? null,
  };
}

let cachedUser: AppUser | null = null;

supabase.auth.getSession().then(({ data }) => {
  cachedUser = normalize(data.session?.user);
});

supabase.auth.onAuthStateChange((_event, session) => {
  cachedUser = normalize(session?.user);
});

/** Equivalente síncrono ao antigo `auth.currentUser` do Firebase. */
export function getCurrentUser(): AppUser | null {
  return cachedUser;
}
