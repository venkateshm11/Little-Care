import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';
import { DEFAULT_MEAL_SCHEDULE, DEFAULT_WATER_PRESETS_ML } from '../../constants/meals';

/**
 * Listens to couple's Bubu-owned preferences doc.
 */
export function subscribeToPreferences(coupleId, onData, onError) {
  if (!isFirebaseConfigured || !db || !coupleId) return () => {};
  return onSnapshot(
    doc(db, 'couples', coupleId, 'settings', 'preferences'),
    (snap) => {
      onData(snap.exists() ? snap.data() : null);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

/**
 * Saves Bubu's preferences strictly matching firestore.rules allowlist:
 * ['defaultGlassSizeMl', 'dailyWaterGoalMl', 'mealSchedule', 'waterPresetsMl',
 *  'theme', 'remindersEnabled', 'quietHoursStart', 'quietHoursEnd', 'updatedAt']
 */
export async function saveBubuPreferences(coupleId, prefs) {
  if (!isFirebaseConfigured || !db) return;
  const payload = {
    defaultGlassSizeMl: Math.min(1500, Math.max(50, Math.round(Number(prefs.defaultGlassSizeMl) || 250))),
    dailyWaterGoalMl: Math.min(10000, Math.max(250, Math.round(Number(prefs.dailyWaterGoalMl) || 2000))),
    mealSchedule: Array.isArray(prefs.mealSchedule) && prefs.mealSchedule.length > 0
      ? prefs.mealSchedule.slice(0, 20)
      : DEFAULT_MEAL_SCHEDULE,
    waterPresetsMl: Array.isArray(prefs.waterPresetsMl) && prefs.waterPresetsMl.length > 0
      ? prefs.waterPresetsMl.slice(0, 10).map((n) => Math.min(3000, Math.max(1, Math.round(Number(n) || 250))))
      : DEFAULT_WATER_PRESETS_ML,
    theme: ['baby-pink', 'peach-blossom', 'lavender-cloud'].includes(prefs.theme) ? prefs.theme : 'baby-pink',
    remindersEnabled: Boolean(prefs.remindersEnabled),
    quietHoursStart: String(prefs.quietHoursStart || '22:30').slice(0, 8),
    quietHoursEnd: String(prefs.quietHoursEnd || '07:30').slice(0, 8),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'couples', coupleId, 'settings', 'preferences'), payload);
}

/**
 * Listens to Dudu's personal preferences doc.
 */
export function subscribeToDuduPreferences(coupleId, onData, onError) {
  if (!isFirebaseConfigured || !db || !coupleId) return () => {};
  return onSnapshot(
    doc(db, 'couples', coupleId, 'settings', 'duduPreferences'),
    (snap) => {
      onData(snap.exists() ? snap.data() : null);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

/**
 * Saves Dudu's preferences strictly matching firestore.rules allowlist:
 * ['theme', 'notificationsEnabled', 'nudgePresets', 'updatedAt']
 */
export async function saveDuduPreferences(coupleId, prefs) {
  if (!isFirebaseConfigured || !db) return;
  const payload = {
    theme: ['baby-pink', 'peach-blossom', 'lavender-cloud'].includes(prefs.theme) ? prefs.theme : 'baby-pink',
    notificationsEnabled: Boolean(prefs.notificationsEnabled),
    nudgePresets: Array.isArray(prefs.nudgePresets) ? prefs.nudgePresets.slice(0, 10) : [],
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'couples', coupleId, 'settings', 'duduPreferences'), payload);
}
