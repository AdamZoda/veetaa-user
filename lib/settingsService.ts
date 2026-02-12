import { supabase } from './supabase';

/**
 * Service to fetch and manage app settings from Supabase
 */

export interface AppSettings {
  support_number: string;
  whatsapp_number?: string;
  [key: string]: string | undefined;
}

/**
 * Fetch a specific setting value by key
 */
export const getSettingValue = async (key: string): Promise<string | null> => {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('value')
      .eq('key', key)
      .single();

    if (error) {
      console.error(`Error fetching setting '${key}':`, error);
      return null;
    }

    return data?.value || null;
  } catch (error) {
    console.error(`Error fetching setting '${key}':`, error);
    return null;
  }
};

/**
 * Fetch all settings at once
 */
export const getAllSettings = async (): Promise<AppSettings> => {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('key, value');

    if (error) {
      console.error('Error fetching settings:', error);
      return getDefaultSettings();
    }

    // Convert array to object
    const settings: AppSettings = {
      support_number: '+212600000000', // Default fallback
    };

    data?.forEach((setting) => {
      settings[setting.key] = setting.value;
    });

    return settings;
  } catch (error) {
    console.error('Error fetching settings:', error);
    return getDefaultSettings();
  }
};

/**
 * Get support phone number
 */
export const getSupportNumber = async (): Promise<string> => {
  const number = await getSettingValue('support_number');
  return number || '+212600000000'; // Fallback default
};

/**
 * Get WhatsApp number (if different from support)
 */
export const getWhatsAppNumber = async (): Promise<string> => {
  const number = await getSettingValue('whatsapp_number');
  // If no WhatsApp number set, use support number
  if (!number) {
    return getSupportNumber();
  }
  return number;
};

/**
 * Subscribe to settings changes in real-time
 */
export const subscribeToSettings = (
  callback: (settings: AppSettings) => void
): (() => void) => {
  // Fetch initial settings
  getAllSettings().then(callback);

  // Subscribe to changes
  const subscription = supabase
    .channel('settings-changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'settings',
      },
      async () => {
        // Refetch all settings when any change occurs
        const updatedSettings = await getAllSettings();
        callback(updatedSettings);
        console.log('Settings updated in real-time:', updatedSettings);
      }
    )
    .subscribe();

  // Return unsubscribe function
  return () => {
    subscription.unsubscribe();
  };
};

/**
 * Default settings fallback
 */
const getDefaultSettings = (): AppSettings => {
  return {
    support_number: '+212600000000',
    whatsapp_number: '+212600000000',
  };
};
