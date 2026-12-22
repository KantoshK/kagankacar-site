import { PantryItem } from '../types';
import { sound } from './sound';

export interface NotificationSettings {
  enabled: boolean;
  notify2DaysBefore: boolean;
  notifyOpenedExpiry: boolean;
  notifyDailyExpired: boolean;
  dailyTime: string; // e.g. "09:00", "14:30"
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: true,
  notify2DaysBefore: true,
  notifyOpenedExpiry: true,
  notifyDailyExpired: true,
  dailyTime: '09:00',
};

export const getStoredNotificationSettings = (): NotificationSettings => {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATION_SETTINGS;
  try {
    const saved = localStorage.getItem('taze_tazye_notification_settings_v1');
    if (saved) {
      return { ...DEFAULT_NOTIFICATION_SETTINGS, ...JSON.parse(saved) };
    }
  } catch {}
  return DEFAULT_NOTIFICATION_SETTINGS;
};

export const NOTIFICATION_GRANTED_KEY = 'taze_tazye_notification_perm_granted_v1';

export const isNativePlatform = () => false;

export const getInitialNotificationPermission = (): string => {
  if (typeof window === 'undefined') return 'default';
  try {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        try {
          localStorage.setItem(NOTIFICATION_GRANTED_KEY, 'true');
        } catch {}
        return 'granted';
      }
      if (Notification.permission === 'denied') {
        return 'denied';
      }
    }
    if (localStorage.getItem(NOTIFICATION_GRANTED_KEY) === 'true') {
      return 'granted';
    }
  } catch {}
  return 'default';
};

export const checkNativeNotificationPermission = async (): Promise<string> => {
  if (typeof window === 'undefined') return 'default';
  if ('Notification' in window) {
    if (Notification.permission === 'granted') {
      try {
        localStorage.setItem(NOTIFICATION_GRANTED_KEY, 'true');
      } catch {}
      return 'granted';
    }
    return Notification.permission;
  }
  return 'default';
};

export const requestNativeNotificationPermission = async (): Promise<boolean> => {
  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      if (Notification.permission === 'granted') {
        try {
          localStorage.setItem(NOTIFICATION_GRANTED_KEY, 'true');
        } catch {}
        return true;
      }
      const perm = await Notification.requestPermission();
      const granted = perm === 'granted';
      if (granted) {
        try {
          localStorage.setItem(NOTIFICATION_GRANTED_KEY, 'true');
        } catch {}
      }
      return granted;
    } catch {
      return false;
    }
  }
  return false;
};

export const triggerHaptic = async (style: 'light' | 'medium' | 'heavy' = 'medium') => {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(style === 'heavy' ? [150, 50, 150] : [50]);
    }
  } catch {}
};

export const scheduleExpiryNativeNotification = async (
  title: string,
  body: string,
  _id: number = Date.now() % 100000,
  _scheduleAt?: Date
) => {
  await triggerHaptic('medium');
  sound.playAlertChime();

  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    new Notification(title, {
      body,
      icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="%23121212"/><text y=".9em" x="50%" text-anchor="middle" font-size="60">🥬</text></svg>',
    });
    return true;
  }

  return false;
};

export const syncItemNotifications = async (
  _items: PantryItem[],
  _customSettings?: NotificationSettings
) => {
  // Web browser notifications are triggered interactively; native background scheduling is iOS-only.
};
