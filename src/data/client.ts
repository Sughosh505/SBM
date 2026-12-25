import { Preferences } from '@capacitor/preferences';
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** False in a build made before the live project existed. The app then says so instead of failing. */
export const configured = Boolean(url && key);

export const supabase = createClient(url || 'http://localhost', key || 'missing', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    // Android's own settings storage, so signing in lasts until the app is removed.
    storage: {
      getItem: async (name) => (await Preferences.get({ key: name })).value,
      setItem: (name, value) => Preferences.set({ key: name, value }),
      removeItem: (name) => Preferences.remove({ key: name }),
    },
  },
});
