import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import {
  createActivity,
  flushOfflineQueue,
  softDeleteActivity,
  subscribeToActivities,
  subscribeToAuditLogs,
  updateActivity,
} from '../services/activities/activityService';
import {
  markMessageRead,
  sendCoupleMessage,
  subscribeToMessages,
} from '../services/messages/messageService';
import {
  saveBubuPreferences,
  saveDuduPreferences,
  subscribeToDuduPreferences,
  subscribeToPreferences,
} from '../services/settings/settingsService';
import {
  cacheLocalActivities,
  getCachedLocalActivities,
  getQueuedOps,
} from '../services/offline/offlineQueue';
import { DEFAULT_DUDU_PREFERENCES, DEFAULT_PREFERENCES } from '../constants/meals';
import { showLocalNotification } from '../services/notifications/notificationService';
import { getDateIST } from '../utils/dateIST';
import { computeDailySummary } from '../utils/stats';
import { generateId } from '../utils/crypto';

const DataContext = createContext(null);
const LOCAL_UI_KEY = 'little-care-ui-prefs-v1';

function loadLocalUI() {
  try {
    const raw = localStorage.getItem(LOCAL_UI_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function saveLocalUI(data) {
  try {
    localStorage.setItem(LOCAL_UI_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

export function DataProvider({ children }) {
  const { user, coupleId, role, partnerUid, isPairedCoupleMember } = useAuth();

  const [serverActivities, setServerActivities] = useState([]);
  const [queuedOps, setQueuedOps] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [serverMessages, setServerMessages] = useState([]);
  const [optimisticMessages, setOptimisticMessages] = useState([]);
  const [messagesError, setMessagesError] = useState(null);
  const [remotePrefs, setRemotePrefs] = useState(null);
  const [remoteDuduPrefs, setRemoteDuduPrefs] = useState(null);

  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [syncMeta, setSyncMeta] = useState({
    fromCache: false,
    hasPendingWrites: false,
    lastSyncedAt: null,
    error: null,
  });
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [isFlushing, setIsFlushing] = useState(false);

  const [localUI, setLocalUI] = useState(() => ({
    soundEnabled: false,
    animationsEnabled: true,
    showPlaceholderLabels: true,
    theme: 'baby-pink',
    reminderBreakfast: true,
    reminderLunch: true,
    reminderSnack: true,
    reminderDinner: true,
    waterReminderMin: 120,
    notifyFood: true,
    notifyWater: true,
    notifyMessages: true,
    notifyDailySummary: true,
    duduQuietStart: '23:00',
    duduQuietEnd: '07:30',
    ...loadLocalUI(),
  }));

  const prevActivityCountRef = useRef(null);
  const prevMsgCountRef = useRef(null);

  const updateLocalUI = useCallback((patch) => {
    setLocalUI((prev) => {
      const next = { ...prev, ...patch };
      saveLocalUI(next);
      return next;
    });
  }, []);

  // Merge preferences cleanly
  const preferences = useMemo(
    () => ({
      ...DEFAULT_PREFERENCES,
      ...(remotePrefs || {}),
      soundEnabled: localUI.soundEnabled,
      animationsEnabled: localUI.animationsEnabled,
      showPlaceholderLabels: localUI.showPlaceholderLabels,
      theme: remotePrefs?.theme || localUI.theme || 'baby-pink',
    }),
    [remotePrefs, localUI]
  );

  const duduPreferences = useMemo(
    () => ({
      ...DEFAULT_DUDU_PREFERENCES,
      ...(remoteDuduPrefs || {}),
      notifyFood: localUI.notifyFood,
      notifyWater: localUI.notifyWater,
      notifyMessages: localUI.notifyMessages,
      notifyDailySummary: localUI.notifyDailySummary,
      quietStart: localUI.duduQuietStart,
      quietEnd: localUI.duduQuietEnd,
      soundEnabled: localUI.soundEnabled,
      animationsEnabled: localUI.animationsEnabled,
      theme: remoteDuduPrefs?.theme || remotePrefs?.theme || localUI.theme || 'baby-pink',
    }),
    [remoteDuduPrefs, remotePrefs, localUI]
  );

  // Apply theme + animation flag to <html>
  const activeTheme = role === 'dudu' ? duduPreferences.theme : preferences.theme;
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme || 'baby-pink');
    document.documentElement.setAttribute(
      'data-animations',
      localUI.animationsEnabled ? 'on' : 'off'
    );
  }, [activeTheme, localUI.animationsEnabled]);

  // Monitor online / offline events and auto-flush IndexedDB queue
  const refreshQueue = useCallback(async () => {
    if (!coupleId) return;
    const ops = await getQueuedOps(coupleId);
    setQueuedOps(ops);
  }, [coupleId]);

  const flushQueueNow = useCallback(async () => {
    if (!coupleId || isFlushing || !navigator.onLine) return;
    setIsFlushing(true);
    try {
      const result = await flushOfflineQueue(coupleId);
      setQueuedOps(result.remainingOps);
      if (result.syncedCount > 0) {
        setSyncMeta((prev) => ({ ...prev, lastSyncedAt: new Date().toISOString(), error: null }));
      }
    } finally {
      setIsFlushing(false);
    }
  }, [coupleId, isFlushing]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      flushQueueNow();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [flushQueueNow]);

  // Subscribe to Firestore real-time streams for the paired couple
  useEffect(() => {
    if (!isPairedCoupleMember || !coupleId) {
      setServerActivities([]);
      setAuditLogs([]);
      setServerMessages([]);
      setOptimisticMessages([]);
      setActivitiesLoading(false);
      return () => {};
    }

    setActivitiesLoading(true);
    // Warm up from IndexedDB cache immediately while live stream connects
    getCachedLocalActivities(coupleId).then((cached) => {
      if (cached.length > 0) {
        setServerActivities((prev) => (prev.length === 0 ? cached : prev));
      }
    });
    refreshQueue();

    const unsubActivities = subscribeToActivities(
      coupleId,
      (items, meta) => {
        setServerActivities(items);
        setActivitiesLoading(false);
        setSyncMeta((prev) => ({
          fromCache: meta.fromCache,
          hasPendingWrites: meta.hasPendingWrites,
          lastSyncedAt: !meta.fromCache && !meta.hasPendingWrites ? new Date().toISOString() : prev.lastSyncedAt,
          error: null,
        }));
        cacheLocalActivities(coupleId, items.slice(0, 400));

        // Optional foreground browser notification for Dudu when Bubu logs something new
        if (role === 'dudu' && prevActivityCountRef.current !== null && items.length > prevActivityCountRef.current) {
          const newest = items[0];
          if (newest && duduPreferences.notificationsEnabled) {
            if (newest.type === 'food' && duduPreferences.notifyFood) {
              showLocalNotification('Little Care 🍓', `Bubu logged ${newest.mealType || 'food'}!`, {
                quietStart: duduPreferences.quietStart,
                quietEnd: duduPreferences.quietEnd,
              });
            } else if (newest.type === 'water' && duduPreferences.notifyWater) {
              showLocalNotification('Little Care 💧', `Bubu drank ${newest.quantityMl} ml of water!`, {
                quietStart: duduPreferences.quietStart,
                quietEnd: duduPreferences.quietEnd,
              });
            }
          }
        }
        prevActivityCountRef.current = items.length;
      },
      (err) => {
        setActivitiesLoading(false);
        setSyncMeta((prev) => ({ ...prev, error: err?.message || 'Connection issue' }));
      }
    );

    const unsubAudit = subscribeToAuditLogs(coupleId, setAuditLogs, () => {});
    const unsubMessages = subscribeToMessages(
      coupleId,
      (msgs) => {
        if (prevMsgCountRef.current !== null && msgs.length > prevMsgCountRef.current) {
          const latest = msgs[msgs.length - 1];
          if (latest && latest.receiverUid === user?.uid) {
            showLocalNotification('Little Care 💌', latest.message, {
              quietStart: role === 'dudu' ? duduPreferences.quietStart : preferences.quietHoursStart,
              quietEnd: role === 'dudu' ? duduPreferences.quietEnd : preferences.quietHoursEnd,
            });
          }
        }
        prevMsgCountRef.current = msgs.length;
        setServerMessages(msgs);
        setMessagesError(null);
        // Drop optimistic messages once confirmed in the live Firestore snapshot
        const confirmedIds = new Set(msgs.map((m) => m.messageId));
        setOptimisticMessages((prev) => prev.filter((m) => !confirmedIds.has(m.messageId)));
      },
      (err) => {
        setMessagesError(err?.message || 'Could not load messages.');
      }
    );
    const unsubPrefs = subscribeToPreferences(coupleId, setRemotePrefs, () => {});
    const unsubDuduPrefs = subscribeToDuduPreferences(coupleId, setRemoteDuduPrefs, () => {});

    // Attempt flushing any leftover offline items on mount
    if (navigator.onLine) {
      flushQueueNow();
    }

    return () => {
      unsubActivities();
      unsubAudit();
      unsubMessages();
      unsubPrefs();
      unsubDuduPrefs();
    };
  }, [isPairedCoupleMember, coupleId, role, user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  // Merge server activities with queued offline ops so UI feels instant & honest
  const activities = useMemo(() => {
    const map = new Map();
    serverActivities.forEach((item) => {
      const state = item._hasPendingWrites
        ? 'pending_sync'
        : item._fromCache && !isOnline
          ? 'saved_locally'
          : 'synced';
      map.set(item.activityId, { ...item, _syncState: state });
    });

    queuedOps.forEach((op) => {
      if (op.operation === 'create' && !map.has(op.activityId)) {
        map.set(op.activityId, {
          ...op.payload,
          status: 'active',
          editCount: 0,
          _syncState: op.syncState,
          _syncError: op.lastError,
        });
      } else if (op.operation === 'update' && map.has(op.activityId)) {
        const existing = map.get(op.activityId);
        map.set(op.activityId, {
          ...existing,
          ...op.payload.patch,
          _syncState: op.syncState,
          _syncError: op.lastError,
        });
      } else if (op.operation === 'delete' && map.has(op.activityId)) {
        const existing = map.get(op.activityId);
        map.set(op.activityId, {
          ...existing,
          status: 'deleted',
          _syncState: op.syncState,
        });
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      String(b.occurredAt || '').localeCompare(String(a.occurredAt || ''))
    );
  }, [serverActivities, queuedOps, isOnline]);

  const activeActivities = useMemo(
    () => activities.filter((a) => a.status !== 'deleted'),
    [activities]
  );

  const todayIST = getDateIST();
  const todaySummary = useMemo(
    () => computeDailySummary(todayIST, activeActivities),
    [todayIST, activeActivities]
  );

  // Merge confirmed server messages with optimistic sending messages so chat feels instant
  const messages = useMemo(() => {
    const map = new Map();
    serverMessages.forEach((m) => map.set(m.messageId, m));
    optimisticMessages.forEach((m) => {
      if (!map.has(m.messageId)) {
        map.set(m.messageId, m);
      }
    });
    return Array.from(map.values()).sort((a, b) =>
      String(a.clientCreatedAt || '').localeCompare(String(b.clientCreatedAt || ''))
    );
  }, [serverMessages, optimisticMessages]);

  const unreadMessageCount = useMemo(
    () => messages.filter((m) => m.receiverUid === user?.uid && !m.readAt).length,
    [messages, user?.uid]
  );

  const pendingSyncCount = queuedOps.filter((o) => o.syncState !== 'failed').length;
  const failedSyncCount = queuedOps.filter((o) => o.syncState === 'failed').length;

  // Actions
  const logFood = useCallback(
    async ({ mealType, customMealLabel, description, photoData, dateIST, occurredAt, isRetrospective }) => {
      if (!user || !coupleId || role !== 'bubu') {
        throw new Error('Only Bubu can log food entries.');
      }
      const res = await createActivity({
        coupleId,
        userId: user.uid,
        type: 'food',
        mealType,
        customMealLabel,
        description,
        photoData,
        dateIST,
        occurredAt,
        isRetrospective,
        dailyWaterGoalMl: preferences.dailyWaterGoalMl,
      });
      refreshQueue().catch(() => {});
      return res;
    },
    [user, coupleId, role, preferences.dailyWaterGoalMl, refreshQueue]
  );

  const logWater = useCallback(
    async ({ quantityMl, description = '', dateIST, occurredAt, isRetrospective }) => {
      if (!user || !coupleId || role !== 'bubu') {
        throw new Error('Only Bubu can log water entries.');
      }
      const res = await createActivity({
        coupleId,
        userId: user.uid,
        type: 'water',
        quantityMl,
        description,
        dateIST,
        occurredAt,
        isRetrospective,
        dailyWaterGoalMl: preferences.dailyWaterGoalMl,
      });
      refreshQueue().catch(() => {});
      return res;
    },
    [user, coupleId, role, preferences.dailyWaterGoalMl, refreshQueue]
  );

  const editActivity = useCallback(
    async (activity, patch, correctionNote) => {
      if (!user || !coupleId || role !== 'bubu') {
        throw new Error('Only Bubu can edit entries.');
      }
      const res = await updateActivity({
        coupleId,
        userId: user.uid,
        activity,
        patch,
        correctionNote,
        dailyWaterGoalMl: preferences.dailyWaterGoalMl,
      });
      refreshQueue().catch(() => {});
      return res;
    },
    [user, coupleId, role, preferences.dailyWaterGoalMl, refreshQueue]
  );

  const deleteActivity = useCallback(
    async (activity, note) => {
      if (!user || !coupleId || role !== 'bubu') {
        throw new Error('Only Bubu can delete entries.');
      }
      const res = await softDeleteActivity({
        coupleId,
        userId: user.uid,
        activity,
        note,
        dailyWaterGoalMl: preferences.dailyWaterGoalMl,
      });
      refreshQueue().catch(() => {});
      return res;
    },
    [user, coupleId, role, preferences.dailyWaterGoalMl, refreshQueue]
  );

  const sendMessage = useCallback(
    async (text, kind = 'text') => {
      if (!user || !coupleId || !role) throw new Error('Not signed in.');
      if (!partnerUid) throw new Error('Waiting for your partner to pair before sending messages.');
      const cleanMessage = String(text || '').trim().slice(0, 500);
      if (!cleanMessage) throw new Error('Message cannot be empty.');

      const messageId = generateId('msg');
      const clientCreatedAt = new Date().toISOString();

      // Immediately show the message in the sender's chat box (0ms latency)
      const optimistic = {
        messageId,
        coupleId,
        senderUid: user.uid,
        senderRole: role,
        receiverUid: partnerUid,
        message: cleanMessage,
        kind: ['text', 'heart', 'preset'].includes(kind) ? kind : 'text',
        readAt: null,
        clientCreatedAt,
        createdAt: null,
        _pending: true,
      };
      setOptimisticMessages((prev) => [...prev, optimistic]);

      try {
        await sendCoupleMessage({
          coupleId,
          senderUid: user.uid,
          senderRole: role,
          receiverUid: partnerUid,
          message: cleanMessage,
          kind,
          messageId,
          clientCreatedAt,
        });
        return messageId;
      } catch (err) {
        // Remove failed optimistic message so user knows it didn't send
        setOptimisticMessages((prev) => prev.filter((m) => m.messageId !== messageId));
        throw err;
      }
    },
    [user, coupleId, role, partnerUid]
  );

  const readMessage = useCallback(
    async (messageId) => {
      if (!coupleId) return;
      await markMessageRead(coupleId, messageId);
    },
    [coupleId]
  );

  const updatePreferences = useCallback(
    async (patch) => {
      const merged = { ...preferences, ...patch };
      if (patch.theme) updateLocalUI({ theme: patch.theme });
      if (role === 'bubu' && coupleId) {
        await saveBubuPreferences(coupleId, merged);
      }
    },
    [preferences, role, coupleId, updateLocalUI]
  );

  const updateDuduPreferences = useCallback(
    async (patch) => {
      const merged = { ...duduPreferences, ...patch };
      if (patch.theme) updateLocalUI({ theme: patch.theme });
      if (role === 'dudu' && coupleId) {
        await saveDuduPreferences(coupleId, merged);
      }
    },
    [duduPreferences, role, coupleId, updateLocalUI]
  );

  const value = {
    activities,
    activeActivities,
    auditLogs,
    messages,
    messagesError,
    unreadMessageCount,
    preferences,
    duduPreferences,
    localUI,
    updateLocalUI,
    todayIST,
    todaySummary,
    activitiesLoading,
    isOnline,
    syncMeta,
    queuedOps,
    pendingSyncCount,
    failedSyncCount,
    isFlushing,
    flushQueueNow,
    logFood,
    logWater,
    editActivity,
    deleteActivity,
    sendMessage,
    readMessage,
    updatePreferences,
    updateDuduPreferences,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
