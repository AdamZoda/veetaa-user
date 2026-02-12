
import { createClient } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';

const supabaseUrl = 'https://lubeapgnjpvlxidxfnhb.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx1YmVhcGduanB2bHhpZHhmbmhiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAyNDAzMjAsImV4cCI6MjA4NTgxNjMyMH0.A6kV2LrklpeAmqoPLLI7zjhGuDlyK5WZ2_MIN8sMJ_M';

// Custom storage adapter for Capacitor mobile apps
const createCapacitorStorage = () => {
  // For web, use localStorage
  if (!Capacitor.isNativePlatform()) {
    return window.localStorage;
  }

  // For mobile, use Capacitor Preferences
  return {
    getItem: async (key: string) => {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        const { value } = await Preferences.get({ key });
        return value;
      } catch (error) {
        console.error('Error reading from Preferences:', error);
        return null;
      }
    },
    setItem: async (key: string, value: string) => {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.set({ key, value });
      } catch (error) {
        console.error('Error writing to Preferences:', error);
      }
    },
    removeItem: async (key: string) => {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.remove({ key });
      } catch (error) {
        console.error('Error removing from Preferences:', error);
      }
    },
  };
};

// Create Supabase client with proper session persistence for web and mobile
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: createCapacitorStorage(),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    storageKey: 'veetaa-auth-token',
    flowType: 'pkce', // More secure for mobile apps
  }
});

/**
 * Get the correct redirect URL for email verification based on platform
 */
export const getEmailRedirectUrl = () => {
  // Redirect to custom verification success page
  return 'https://confirmed-email.vercel.app/';
};

/**
 * Helper pour convertir un DataURL (base64) en Blob pour l'upload Supabase Storage
 */
export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return await res.blob();
}
