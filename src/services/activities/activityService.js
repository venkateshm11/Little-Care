import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';
import { generateId } from '../../utils/crypto';
import { getDateIST } from '../../utils/dateIST';
import { computeDailySummary } from '../../utils/stats';
import {
  enqueueActivityOp,
  getQueuedOps,
  removeQueuedOp,
  updateQueuedOp,
} from '../offline/offlineQueue';

/**
 * Builds the exact 21-key Activity document required by firebase/firestore.rules.
 */
export function buildActivityDoc({
  activityId,
  coupleId,
  userId,
  type,
  mealType = null,
  quantityMl = null,
  description = '',
  customMealLabel = null,
  photoUrl = null,
  photoData = null,
  dateIST,
  occurredAt,
  clientCreatedAt,
  isRetrospective = false,
  source = 'online',
}) {
  const safeOccurredAt = occurredAt || new Date().toISOString();
  const safeDateIST = dateIST || getDateIST(safeOccurredAt);
  const safeClientCreatedAt = clientCreatedAt || new Date().toISOString();

  return {
    activityId,
    coupleId,
    userId,
    type,
    mealType: type === 'food' ? String(mealType || 'other').slice(0, 40) : null,
    quantityMl: type === 'water' ? Math.round(Number(quantityMl) || 250) : null,
    description: String(description || '').trim().slice(0, 500),
    customMealLabel:
      type === 'food' && customMealLabel ? String(customMealLabel).trim().slice(0, 60) : null,
    photoUrl: photoUrl || null,
    photoData: photoData || null,
    dateIST: safeDateIST,
    occurredAt: safeOccurredAt,
    clientCreatedAt: safeClientCreatedAt,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    status: 'active',
    isRetrospective: Boolean(isRetrospective),
    editCount: 0,
    source,
    lastCorrectedAt: null,
    correctionNote: null,
  };
}

/**
 * Recomputes & writes dailySummaries/{dateIST} atomically from active activities of that day.
 */
async function syncDailySummaryDoc(coupleId, dateIST, dailyWaterGoalMl = 2000) {
  const q = query(
    collection(db, 'couples', coupleId, 'activities'),
    where('dateIST', '==', dateIST),
    where('status', '==', 'active')
  );
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => d.data());
  const summary = computeDailySummary(dateIST, rows);

  await setDoc(doc(db, 'couples', coupleId, 'dailySummaries', dateIST), {
    dateIST,
    coupleId,
    foodCount: summary.foodCount,
    waterCount: summary.waterCount,
    waterTotalMl: summary.waterTotalMl,
    completedMeals: summary.completedMeals.slice(0, 50),
    dailyWaterGoalMl: Math.min(10000, Math.max(250, Math.round(Number(dailyWaterGoalMl) || 2000))),
    goalMet: summary.waterTotalMl >= (Number(dailyWaterGoalMl) || 2000),
    updatedAt: serverTimestamp(),
  });
}

/**
 * Real-time listener for activities within a couple (returns unsubscribe).
 * Also passes metadata.hasPendingWrites so UI accurately reflects sync state.
 */
export function subscribeToActivities(coupleId, onData, onError) {
  if (!isFirebaseConfigured || !db || !coupleId) return () => {};
  const q = query(
    collection(db, 'couples', coupleId, 'activities'),
    orderBy('occurredAt', 'desc')
  );
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...d.data(),
        _fromCache: d.metadata.fromCache,
        _hasPendingWrites: d.metadata.hasPendingWrites,
      }));
      onData(items, {
        fromCache: snapshot.metadata.fromCache,
        hasPendingWrites: snapshot.metadata.hasPendingWrites,
      });
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

/**
 * Real-time listener for a couple's auditLogs (correction history).
 */
export function subscribeToAuditLogs(coupleId, onData, onError) {
  if (!isFirebaseConfigured || !db || !coupleId) return () => {};
  const q = query(
    collection(db, 'couples', coupleId, 'auditLogs'),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data()));
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

/**
 * Idempotent create of a food or water activity.
 * If offline (or write fails due to network), stores cleanly in IndexedDB queue.
 */
export async function createActivity({
  coupleId,
  userId,
  type,
  mealType = null,
  quantityMl = null,
  description = '',
  customMealLabel = null,
  photoUrl = null,
  photoData = null,
  dateIST = null,
  occurredAt = null,
  isRetrospective = false,
  dailyWaterGoalMl = 2000,
  existingActivityId = null,
}) {
  const activityId = existingActivityId || generateId(type === 'water' ? 'wtr' : 'food');
  const nowIso = new Date().toISOString();
  const safeOccurredAt = occurredAt || nowIso;
  const safeDateIST = dateIST || getDateIST(safeOccurredAt);

  const plainPayload = {
    activityId,
    coupleId,
    userId,
    type,
    mealType: type === 'food' ? String(mealType || 'other').slice(0, 40) : null,
    quantityMl: type === 'water' ? Math.round(Number(quantityMl) || 250) : null,
    description: String(description || '').trim().slice(0, 500),
    customMealLabel:
      type === 'food' && customMealLabel ? String(customMealLabel).trim().slice(0, 60) : null,
    photoUrl: photoUrl || null,
    photoData: photoData || null,
    dateIST: safeDateIST,
    occurredAt: safeOccurredAt,
    clientCreatedAt: nowIso,
    isRetrospective: Boolean(isRetrospective),
    dailyWaterGoalMl,
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await enqueueActivityOp({
      queueId: activityId,
      activityId,
      coupleId,
      operation: 'create',
      payload: { ...plainPayload, source: 'offline_sync' },
      syncState: 'saved_locally',
    });
    return {
      activity: { ...plainPayload, status: 'active', editCount: 0, _syncState: 'saved_locally' },
      syncState: 'saved_locally',
    };
  }

  try {
    await writeActivityToServer({ ...plainPayload, source: 'online' });
    return {
      activity: { ...plainPayload, status: 'active', editCount: 0, _syncState: 'synced' },
      syncState: 'synced',
    };
  } catch (err) {
    const isNetwork =
      err?.code === 'unavailable' ||
      err?.code === 'deadline-exceeded' ||
      /network|offline|fetch/i.test(err?.message || '');

    if (isNetwork) {
      await enqueueActivityOp({
        queueId: activityId,
        activityId,
        coupleId,
        operation: 'create',
        payload: { ...plainPayload, source: 'offline_sync' },
        syncState: 'pending_sync',
        lastError: err?.message || 'Waiting for connection',
      });
      return {
        activity: { ...plainPayload, status: 'active', editCount: 0, _syncState: 'pending_sync' },
        syncState: 'pending_sync',
      };
    }
    throw err;
  }
}

async function writeActivityToServer(payload) {
  const actRef = doc(db, 'couples', payload.coupleId, 'activities', payload.activityId);
  const logId = generateId('log');
  const logRef = doc(db, 'couples', payload.coupleId, 'auditLogs', logId);

  await runTransaction(db, async (tx) => {
    const existing = await tx.get(actRef);
    // Idempotency guard: if this exact activityId already landed, do not duplicate or overwrite
    if (existing.exists()) {
      return;
    }

    tx.set(
      actRef,
      buildActivityDoc({
        ...payload,
        source: payload.source || 'online',
      })
    );

    tx.set(logRef, {
      logId,
      coupleId: payload.coupleId,
      activityId: payload.activityId,
      actorUid: payload.userId,
      action: 'create',
      note: payload.isRetrospective ? 'Retrospective entry logged' : null,
      changes: {
        type: payload.type,
        mealType: payload.mealType,
        quantityMl: payload.quantityMl,
        dateIST: payload.dateIST,
      },
      createdAt: serverTimestamp(),
    });
  });

  // Secondary summary document sync runs in the background so Bubu's UI never waits on it
  syncDailySummaryDoc(payload.coupleId, payload.dateIST, payload.dailyWaterGoalMl).catch(() => {});
}

/**
 * Updates an existing activity with an audit trail entry (Bubu only).
 */
export async function updateActivity({
  coupleId,
  userId,
  activity,
  patch,
  correctionNote = '',
  dailyWaterGoalMl = 2000,
}) {
  const nextDateIST = patch.dateIST || activity.dateIST;
  const oldDateIST = activity.dateIST;
  const opPayload = {
    activityId: activity.activityId,
    coupleId,
    userId,
    patch: {
      mealType:
        activity.type === 'food'
          ? String(patch.mealType ?? activity.mealType ?? 'other').slice(0, 40)
          : null,
      quantityMl:
        activity.type === 'water'
          ? Math.round(Number(patch.quantityMl ?? activity.quantityMl) || 250)
          : null,
      description: String(patch.description ?? activity.description ?? '').trim().slice(0, 500),
      customMealLabel:
        activity.type === 'food'
          ? patch.customMealLabel !== undefined
            ? patch.customMealLabel
              ? String(patch.customMealLabel).trim().slice(0, 60)
              : null
            : activity.customMealLabel || null
          : null,
      photoData: patch.photoData !== undefined ? patch.photoData : activity.photoData || null,
      dateIST: nextDateIST,
      occurredAt: patch.occurredAt || activity.occurredAt,
      isRetrospective:
        patch.isRetrospective !== undefined ? Boolean(patch.isRetrospective) : Boolean(activity.isRetrospective),
    },
    correctionNote: String(correctionNote || '').trim().slice(0, 300) || 'Entry updated',
    oldDateIST,
    dailyWaterGoalMl,
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await enqueueActivityOp({
      queueId: `upd_${activity.activityId}_${Date.now()}`,
      activityId: activity.activityId,
      coupleId,
      operation: 'update',
      payload: opPayload,
      syncState: 'saved_locally',
    });
    return { syncState: 'saved_locally' };
  }

  await applyUpdateToServer(opPayload);
  return { syncState: 'synced' };
}

async function applyUpdateToServer(opPayload) {
  const actRef = doc(db, 'couples', opPayload.coupleId, 'activities', opPayload.activityId);
  const logId = generateId('log');
  const logRef = doc(db, 'couples', opPayload.coupleId, 'auditLogs', logId);

  const batch = writeBatch(db);
  const currentSnap = await getDoc(actRef);
  if (!currentSnap.exists()) {
    throw new Error('Activity not found.');
  }
  const current = currentSnap.data();

  batch.update(actRef, {
    ...opPayload.patch,
    editCount: (Number(current.editCount) || 0) + 1,
    lastCorrectedAt: serverTimestamp(),
    correctionNote: opPayload.correctionNote,
    updatedAt: serverTimestamp(),
  });

  batch.set(logRef, {
    logId,
    coupleId: opPayload.coupleId,
    activityId: opPayload.activityId,
    actorUid: opPayload.userId,
    action: 'edit',
    note: opPayload.correctionNote,
    changes: {
      before: {
        mealType: current.mealType,
        quantityMl: current.quantityMl,
        description: current.description,
        dateIST: current.dateIST,
      },
      after: {
        mealType: opPayload.patch.mealType,
        quantityMl: opPayload.patch.quantityMl,
        description: opPayload.patch.description,
        dateIST: opPayload.patch.dateIST,
      },
    },
    createdAt: serverTimestamp(),
  });

  await batch.commit();

  syncDailySummaryDoc(opPayload.coupleId, opPayload.patch.dateIST, opPayload.dailyWaterGoalMl).catch(() => {});
  if (opPayload.oldDateIST && opPayload.oldDateIST !== opPayload.patch.dateIST) {
    syncDailySummaryDoc(opPayload.coupleId, opPayload.oldDateIST, opPayload.dailyWaterGoalMl).catch(() => {});
  }
}

/**
 * Soft-deletes an activity (preserves audit trail; never hard-deletes).
 */
export async function softDeleteActivity({
  coupleId,
  userId,
  activity,
  note = 'Removed by Bubu',
  dailyWaterGoalMl = 2000,
}) {
  const opPayload = {
    activityId: activity.activityId,
    coupleId,
    userId,
    dateIST: activity.dateIST,
    note: String(note || 'Removed by Bubu').slice(0, 300),
    dailyWaterGoalMl,
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await enqueueActivityOp({
      queueId: `del_${activity.activityId}_${Date.now()}`,
      activityId: activity.activityId,
      coupleId,
      operation: 'delete',
      payload: opPayload,
      syncState: 'saved_locally',
    });
    return { syncState: 'saved_locally' };
  }

  await applyDeleteToServer(opPayload);
  return { syncState: 'synced' };
}

async function applyDeleteToServer(opPayload) {
  const actRef = doc(db, 'couples', opPayload.coupleId, 'activities', opPayload.activityId);
  const logId = generateId('log');
  const logRef = doc(db, 'couples', opPayload.coupleId, 'auditLogs', logId);

  const currentSnap = await getDoc(actRef);
  if (!currentSnap.exists()) return;
  const current = currentSnap.data();

  const batch = writeBatch(db);
  batch.update(actRef, {
    status: 'deleted',
    editCount: (Number(current.editCount) || 0) + 1,
    lastCorrectedAt: serverTimestamp(),
    correctionNote: opPayload.note,
    updatedAt: serverTimestamp(),
  });
  batch.set(logRef, {
    logId,
    coupleId: opPayload.coupleId,
    activityId: opPayload.activityId,
    actorUid: opPayload.userId,
    action: 'delete',
    note: opPayload.note,
    changes: {
      type: current.type,
      mealType: current.mealType,
      quantityMl: current.quantityMl,
      dateIST: current.dateIST,
    },
    createdAt: serverTimestamp(),
  });

  await batch.commit();
  syncDailySummaryDoc(opPayload.coupleId, opPayload.dateIST, opPayload.dailyWaterGoalMl).catch(() => {});
}

/**
 * Replays queued IndexedDB operations to Firestore in FIFO order.
 * Returns { syncedCount, failedCount, remainingOps }.
 */
export async function flushOfflineQueue(coupleId) {
  if (!isFirebaseConfigured || !db || !coupleId) {
    return { syncedCount: 0, failedCount: 0, remainingOps: [] };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const remainingOps = await getQueuedOps(coupleId);
    return { syncedCount: 0, failedCount: 0, remainingOps };
  }

  const ops = await getQueuedOps(coupleId);
  let syncedCount = 0;
  let failedCount = 0;

  for (const op of ops) {
    try {
      await updateQueuedOp(op.queueId, { syncState: 'pending_sync' });
      if (op.operation === 'create') {
        await writeActivityToServer({ ...op.payload, source: 'offline_sync' });
      } else if (op.operation === 'update') {
        await applyUpdateToServer(op.payload);
      } else if (op.operation === 'delete') {
        await applyDeleteToServer(op.payload);
      }
      await removeQueuedOp(op.queueId);
      syncedCount += 1;
    } catch (err) {
      failedCount += 1;
      await updateQueuedOp(op.queueId, {
        syncState: 'failed',
        attempts: (op.attempts || 0) + 1,
        lastError: err?.message || 'Could not sync right now',
      });
    }
  }

  const remainingOps = await getQueuedOps(coupleId);
  return { syncedCount, failedCount, remainingOps };
}
