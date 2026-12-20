/**
 * Browser Notification & Optional FCM Registration Helper.
 *
 * On Firebase Spark free plan:
 * - Local foreground reminders and Web Notifications work with explicit user consent.
 * - Background push notifications when the app is closed require FCM Web Push
 *   plus a trusted sender (e.g., Cloud Functions on Blaze plan, or a separate server).
 * The core application works seamlessly even when notifications are disabled.
 */

import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { app, db, isFirebaseConfigured } from '../firebase/config';

export function getNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.requestPermission();
}

export function isWithinQuietHours(quietStart = '22:30', quietEnd = '07:30', now = new Date()) {
  const parseMin = (hhmm) => {
    const [h, m] = String(hhmm || '00:00').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const current = now.getHours() * 60 + now.getMinutes();
  const start = parseMin(quietStart);
  const end = parseMin(quietEnd);
  if (start === end) return false;
  if (start < end) {
    return current >= start && current < end;
  }
  // Wraps midnight
  return current >= start || current < end;
}

export function showLocalNotification(title, body, { quietStart, quietEnd } = {}) {
  if (getNotificationPermission() !== 'granted') return false;
  if (quietStart && quietEnd && isWithinQuietHours(quietStart, quietEnd)) return false;
  try {
    new Notification(title, {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: `little-care-${title}`,
      renotify: false,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Registers an FCM web push token if VITE_FIREBASE_VAPID_KEY is configured.
 * Gracefully returns null on browsers/plans without push configured.
 */
export async function registerFcmDeviceToken(uid) {
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
  if (!vapidKey || !isFirebaseConfigured || !app || !db || !uid) return null;
  if (getNotificationPermission() !== 'granted') return null;

  try {
    const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
    const supported = await isSupported();
    if (!supported) return null;

    const messaging = getMessaging(app);
    const swReg = await navigator.serviceWorker?.ready;
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: swReg,
    });
    if (!token) return null;

    const deviceId = `web_${btoa(navigator.userAgent.slice(0, 24)).replace(/[^A-Za-z0-9]/g, '').slice(0, 16) || 'browser'}`;
    await setDoc(doc(db, 'users', uid, 'devices', deviceId), {
      deviceId,
      fcmToken: token,
      platform: 'web',
      userAgent: navigator.userAgent.slice(0, 250),
      enabled: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return token;
  } catch {
    return null;
  }
}
