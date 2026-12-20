import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  limit,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';
import { generateId } from '../../utils/crypto';

export function subscribeToMessages(coupleId, onData, onError) {
  if (!isFirebaseConfigured || !db || !coupleId) return () => {};
  // Order by clientCreatedAt (always non-null ISO string) so newly sent messages
  // appear immediately before serverTimestamp() resolves — never dropped or reordered.
  const q = query(
    collection(db, 'couples', coupleId, 'messages'),
    orderBy('clientCreatedAt', 'desc'),
    limit(80)
  );
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          ...d.data(),
          _pending: d.metadata.hasPendingWrites,
        }))
        .sort((a, b) => String(a.clientCreatedAt || '').localeCompare(String(b.clientCreatedAt || '')));
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function sendCoupleMessage({
  coupleId,
  senderUid,
  senderRole,
  receiverUid,
  message,
  kind = 'text',
  messageId: providedId = null,
  clientCreatedAt: providedTime = null,
}) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  if (!receiverUid) {
    throw new Error('Waiting for your partner to pair before sending messages.');
  }
  const cleanMessage = String(message || '').trim().slice(0, 500);
  if (!cleanMessage) {
    throw new Error('Message cannot be empty.');
  }

  const messageId = providedId || generateId('msg');
  const clientCreatedAt = providedTime || new Date().toISOString();
  await setDoc(doc(db, 'couples', coupleId, 'messages', messageId), {
    messageId,
    coupleId,
    senderUid,
    senderRole,
    receiverUid,
    message: cleanMessage,
    kind: ['text', 'heart', 'preset'].includes(kind) ? kind : 'text',
    readAt: null,
    clientCreatedAt,
    createdAt: serverTimestamp(),
  });
  return messageId;
}

export async function markMessageRead(coupleId, messageId) {
  if (!isFirebaseConfigured || !db) return;
  try {
    await updateDoc(doc(db, 'couples', coupleId, 'messages', messageId), {
      readAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if already marked read or offline
  }
}
