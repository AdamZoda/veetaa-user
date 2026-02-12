import { PushNotifications, Token, PushNotificationSchema, ActionPerformed } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';

export interface NotificationPreferences {
  orderUpdates: boolean;
  deliveryAlerts: boolean;
  promotions: boolean;
  newProducts: boolean;
  chatMessages: boolean;
  emailNotifications: boolean;
}

// Check if running on a native platform
export const isNativePlatform = () => {
  return Capacitor.isNativePlatform();
};

// Initialize push notifications
export const initializePushNotifications = async (): Promise<boolean> => {
  if (!isNativePlatform()) {
    console.log('Push notifications only available on native platforms');
    return false;
  }

  try {
    // Request permission
    const permissionStatus = await PushNotifications.requestPermissions();
    
    if (permissionStatus.receive === 'granted') {
      // Register with Apple / Google to receive push notifications
      await PushNotifications.register();
      return true;
    } else {
      console.log('Push notification permission denied');
      return false;
    }
  } catch (error) {
    console.error('Error initializing push notifications:', error);
    return false;
  }
};

// Check current permission status
export const checkNotificationPermission = async (): Promise<'granted' | 'denied' | 'prompt'> => {
  if (!isNativePlatform()) {
    return 'denied';
  }

  try {
    const permissionStatus = await PushNotifications.checkPermissions();
    return permissionStatus.receive;
  } catch (error) {
    console.error('Error checking notification permission:', error);
    return 'denied';
  }
};

// Request notification permission
export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!isNativePlatform()) {
    return false;
  }

  try {
    const permissionStatus = await PushNotifications.requestPermissions();
    return permissionStatus.receive === 'granted';
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return false;
  }
};

// Set up notification listeners
export const setupNotificationListeners = (
  onTokenReceived?: (token: string) => void,
  onNotificationReceived?: (notification: PushNotificationSchema) => void,
  onNotificationAction?: (notification: ActionPerformed) => void
) => {
  if (!isNativePlatform()) {
    return;
  }

  // Registration successful - save token to backend
  PushNotifications.addListener('registration', (token: Token) => {
    console.log('Push notification registration successful, token:', token.value);
    if (onTokenReceived) {
      onTokenReceived(token.value);
    }
    // TODO: Send token to your backend server
    saveDeviceToken(token.value);
  });

  // Registration failed
  PushNotifications.addListener('registrationError', (error: any) => {
    console.error('Push notification registration error:', error);
  });

  // Notification received while app is in foreground
  PushNotifications.addListener('pushNotificationReceived', (notification: PushNotificationSchema) => {
    console.log('Push notification received:', notification);
    if (onNotificationReceived) {
      onNotificationReceived(notification);
    }
  });

  // User tapped on a notification
  PushNotifications.addListener('pushNotificationActionPerformed', (notification: ActionPerformed) => {
    console.log('Push notification action performed:', notification);
    if (onNotificationAction) {
      onNotificationAction(notification);
    }
  });
};

// Remove all notification listeners
export const removeNotificationListeners = async () => {
  if (!isNativePlatform()) {
    return;
  }

  await PushNotifications.removeAllListeners();
};

// Save device token to backend (you'll need to implement this with your Supabase setup)
const saveDeviceToken = async (token: string) => {
  try {
    // Store token in local storage for now
    localStorage.setItem('veetaa_device_token', token);
    
    // TODO: Save to Supabase database
    // const { data: { user } } = await supabase.auth.getUser();
    // if (user) {
    //   await supabase.from('device_tokens').upsert({
    //     user_id: user.id,
    //     token: token,
    //     platform: Capacitor.getPlatform(),
    //     updated_at: new Date().toISOString()
    //   });
    // }
  } catch (error) {
    console.error('Error saving device token:', error);
  }
};

// Get saved device token
export const getDeviceToken = (): string | null => {
  return localStorage.getItem('veetaa_device_token');
};

// Get notification preferences
export const getNotificationPreferences = (): NotificationPreferences => {
  const savedPreferences = localStorage.getItem('veetaa_notification_preferences');
  if (savedPreferences) {
    try {
      return JSON.parse(savedPreferences);
    } catch (error) {
      console.error('Error loading notification preferences:', error);
    }
  }
  
  // Default preferences
  return {
    orderUpdates: true,
    deliveryAlerts: true,
    promotions: true,
    newProducts: false,
    chatMessages: true,
    emailNotifications: false
  };
};

// Save notification preferences
export const saveNotificationPreferences = (preferences: NotificationPreferences) => {
  localStorage.setItem('veetaa_notification_preferences', JSON.stringify(preferences));
};

// Create a local notification (for testing or immediate feedback)
export const createLocalNotification = async (title: string, body: string) => {
  if (!isNativePlatform()) {
    return;
  }

  try {
    await PushNotifications.createChannel({
      id: 'veetaa-orders',
      name: 'Order Updates',
      description: 'Notifications about your orders',
      importance: 5,
      visibility: 1,
      sound: 'default',
      vibration: true,
    });

    // Note: Local notifications require additional setup
    // For now, this creates a channel for remote notifications
    console.log('Notification channel created');
  } catch (error) {
    console.error('Error creating local notification:', error);
  }
};

// Clear all notifications
export const clearAllNotifications = async () => {
  if (!isNativePlatform()) {
    return;
  }

  try {
    await PushNotifications.removeAllDeliveredNotifications();
  } catch (error) {
    console.error('Error clearing notifications:', error);
  }
};

// Get delivered notifications
export const getDeliveredNotifications = async () => {
  if (!isNativePlatform()) {
    return [];
  }

  try {
    const result = await PushNotifications.getDeliveredNotifications();
    return result.notifications;
  } catch (error) {
    console.error('Error getting delivered notifications:', error);
    return [];
  }
};
