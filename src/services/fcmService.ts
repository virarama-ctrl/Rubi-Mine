import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';
import { Language, NotificationPreferences } from '../game/types';
import { firebaseApp, removeUserFcmTokens, upsertFcmTokenRecord } from './firebase';

export interface PushRegistrationOutcome {
  permission: 'default' | 'granted' | 'denied';
  tokenObtained: boolean;
  platform: 'web' | 'android';
  vapidMissing?: boolean;
}

export function getBrowserNotificationPermission(): 'default' | 'granted' | 'denied' {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'default';
  }
  return Notification.permission;
}

export async function registerDevicePushToken(params: {
  uid: string;
  language: Language;
  prefs: NotificationPreferences;
}): Promise<PushRegistrationOutcome> {
  // Check native Android Capacitor PushNotifications bridge first if running in APK/AAB wrapper
  const cap = (window as unknown as {
    Capacitor?: {
      Plugins?: {
        PushNotifications?: {
          requestPermissions: () => Promise<{ receive: string }>;
          register: () => Promise<void>;
          addListener: (
            event: string,
            cb: (data: { value?: string }) => void
          ) => { remove: () => void };
        };
      };
    };
  }).Capacitor;

  if (cap?.Plugins?.PushNotifications) {
    try {
      const perm = await cap.Plugins.PushNotifications.requestPermissions();
      if (perm.receive !== 'granted') {
        return { permission: 'denied', tokenObtained: false, platform: 'android' };
      }

      const tokenPromise = new Promise<string | null>((resolve) => {
        const timeout = window.setTimeout(() => resolve(null), 6000);
        const handle = cap.Plugins!.PushNotifications!.addListener('registration', (data) => {
          window.clearTimeout(timeout);
          handle.remove();
          resolve(data.value || null);
        });
      });

      await cap.Plugins.PushNotifications.register();
      const nativeToken = await tokenPromise;
      if (nativeToken) {
        await upsertFcmTokenRecord({
          uid: params.uid,
          token: nativeToken,
          platform: 'android',
          language: params.language,
          prefs: { ...params.prefs, permissionAsked: true, permissionState: 'granted' },
        });
        return { permission: 'granted', tokenObtained: true, platform: 'android' };
      }
      return { permission: 'granted', tokenObtained: false, platform: 'android' };
    } catch {
      return { permission: 'default', tokenObtained: false, platform: 'android' };
    }
  }

  // Web Push FCM path
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return { permission: 'default', tokenObtained: false, platform: 'web' };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    return {
      permission: permission === 'denied' ? 'denied' : 'default',
      tokenObtained: false,
      platform: 'web',
    };
  }

  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined;
  const supported = await isSupported().catch(() => false);
  if (!supported || !vapidKey) {
    return {
      permission: 'granted',
      tokenObtained: false,
      platform: 'web',
      vapidMissing: !vapidKey,
    };
  }

  try {
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const messaging = getMessaging(firebaseApp);
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    if (token) {
      await upsertFcmTokenRecord({
        uid: params.uid,
        token,
        platform: 'web',
        language: params.language,
        prefs: { ...params.prefs, permissionAsked: true, permissionState: 'granted' },
      });
      return { permission: 'granted', tokenObtained: true, platform: 'web' };
    }
  } catch {
    // Web push unavailable or blocked by browser context
  }

  return { permission: 'granted', tokenObtained: false, platform: 'web' };
}

export async function syncExistingPushTokenPrefs(params: {
  uid: string;
  language: Language;
  prefs: NotificationPreferences;
}): Promise<void> {
  if (!params.prefs.masterEnabled) {
    await removeUserFcmTokens(params.uid).catch(() => {});
    return;
  }

  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined;
  const supported = await isSupported().catch(() => false);
  if (supported && vapidKey && getBrowserNotificationPermission() === 'granted') {
    try {
      const reg = await navigator.serviceWorker.getRegistration('/firebase-messaging-sw.js');
      if (reg) {
        const messaging = getMessaging(firebaseApp);
        const token = await getToken(messaging, {
          vapidKey,
          serviceWorkerRegistration: reg,
        });
        if (token) {
          await upsertFcmTokenRecord({
            uid: params.uid,
            token,
            platform: 'web',
            language: params.language,
            prefs: params.prefs,
          });
        }
      }
    } catch {
      // Non-fatal
    }
  }
}

export async function attachForegroundPushListener(
  onPayload: (payload: { title: string; body: string; destinationUrl?: string }) => void
): Promise<() => void> {
  const supported = await isSupported().catch(() => false);
  if (!supported || typeof window === 'undefined') return () => {};
  try {
    const messaging = getMessaging(firebaseApp);
    return onMessage(messaging, (payload) => {
      const title = payload.notification?.title || payload.data?.title || 'RUBI MINE';
      const body = payload.notification?.body || payload.data?.body || '';
      const destinationUrl = payload.data?.destinationUrl;
      if (title || body) {
        onPayload({ title, body, destinationUrl });
      }
    });
  } catch {
    return () => {};
  }
}
