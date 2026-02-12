import { Capacitor } from '@capacitor/core';

/**
 * Make a phone call using the native dialer
 * On Android, this will use the CALL_PHONE permission
 */
export const makePhoneCall = (phoneNumber: string): void => {
  const cleanNumber = phoneNumber.replace(/[^0-9+]/g, '');
  
  if (Capacitor.isNativePlatform()) {
    // On native platforms, use tel: protocol
    window.location.href = `tel:${cleanNumber}`;
  } else {
    // On web, open tel: link
    window.open(`tel:${cleanNumber}`, '_self');
  }
};

/**
 * Open the native maps app with directions to a location
 */
export const openMaps = (latitude: number, longitude: number, label?: string): void => {
  const encodedLabel = label ? encodeURIComponent(label) : '';
  
  if (Capacitor.getPlatform() === 'android') {
    // Android Google Maps
    window.open(`geo:${latitude},${longitude}?q=${latitude},${longitude}(${encodedLabel})`, '_system');
  } else if (Capacitor.getPlatform() === 'ios') {
    // iOS Apple Maps
    window.open(`maps://?q=${encodedLabel}&ll=${latitude},${longitude}`, '_system');
  } else {
    // Web fallback - Google Maps
    window.open(`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`, '_blank');
  }
};

/**
 * Share content using the native share dialog
 */
export const shareContent = async (text: string, url?: string): Promise<void> => {
  if (navigator.share) {
    try {
      await navigator.share({
        text,
        url
      });
    } catch (error) {
      console.log('Share cancelled or failed:', error);
    }
  } else {
    // Fallback for browsers without share API
    const shareText = url ? `${text} ${url}` : text;
    navigator.clipboard?.writeText(shareText);
    alert('Lien copié dans le presse-papiers!');
  }
};

/**
 * Check if running on a native platform
 */
export const isNative = (): boolean => {
  return Capacitor.isNativePlatform();
};

/**
 * Get the current platform
 */
export const getPlatform = (): string => {
  return Capacitor.getPlatform();
};
