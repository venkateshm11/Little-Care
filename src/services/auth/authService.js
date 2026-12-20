import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  runTransaction,
  serverTimestamp,
  Timestamp,
  collection,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../firebase/config';
import { generateId, generateInviteCode, normalizeInviteCode } from '../../utils/crypto';
import { clearOfflineStorage } from '../offline/offlineQueue';
import { DEFAULT_MEAL_SCHEDULE, DEFAULT_WATER_PRESETS_ML } from '../../constants/meals';

function ensureConfigured() {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error('Firebase is not configured yet. Please add your .env.local keys first.');
  }
}

export function mapAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email or password is incorrect.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network issue. Please check your connection and try again.';
    case 'permission-denied':
      return 'Access denied. Only the two authorized Little Care accounts can access this space.';
    default:
      return error?.message || 'Something went wrong. Please try again.';
  }
}

export async function signInWithEmail(email, password) {
  ensureConfigured();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function registerWithEmail(email, password, displayName = 'Member') {
  ensureConfigured();
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const safeName = String(displayName || 'Member').trim().slice(0, 40);
  if (safeName) {
    await updateProfile(cred.user, { displayName: safeName }).catch(() => {});
  }
  const userRef = doc(db, 'users', cred.user.uid);
  const existing = await getDoc(userRef);
  if (!existing.exists()) {
    await setDoc(userRef, {
      uid: cred.user.uid,
      displayName: safeName || 'Member',
      role: null,
      character: null,
      coupleId: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  return cred.user;
}

export async function logoutUser() {
  await clearOfflineStorage();
  if (auth) {
    await signOut(auth);
  }
}

export async function sendPasswordReset(email) {
  ensureConfigured();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function fetchUserProfile(uid) {
  ensureConfigured();
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function fetchPairingStatus() {
  ensureConfigured();
  const snap = await getDoc(doc(db, 'appConfig', 'pairing'));
  return snap.exists() ? snap.data() : null;
}

export async function fetchCouple(coupleId) {
  ensureConfigured();
  if (!coupleId) return null;
  const snap = await getDoc(doc(db, 'couples', coupleId));
  return snap.exists() ? snap.data() : null;
}

export async function updateDisplayName(uid, displayName) {
  ensureConfigured();
  const clean = String(displayName || '').trim().slice(0, 40);
  if (!clean) throw new Error('Display name cannot be empty.');
  await updateDoc(doc(db, 'users', uid), {
    displayName: clean,
    updatedAt: serverTimestamp(),
  });
  if (auth.currentUser && auth.currentUser.uid === uid) {
    await updateProfile(auth.currentUser, { displayName: clean }).catch(() => {});
  }
  return clean;
}

/**
 * PHASE 1 OF PAIRING — Bubu initializes the private couple space atomically.
 * Creates appConfig/pairing, couples/{coupleId}, and sets users/{uid} role='bubu'.
 * Strictly matches firebase/firestore.rules atomic getAfter() contract.
 */
export async function initializeCoupleAsBubu(user, displayName = 'Bubu') {
  ensureConfigured();
  const uid = user.uid;
  const safeName = String(displayName || 'Bubu').trim().slice(0, 40) || 'Bubu';
  const coupleId = generateId('lc');

  const pairingRef = doc(db, 'appConfig', 'pairing');
  const coupleRef = doc(db, 'couples', coupleId);
  const userRef = doc(db, 'users', uid);

  await runTransaction(db, async (tx) => {
    const pairingSnap = await tx.get(pairingRef);
    if (pairingSnap.exists()) {
      throw new Error('This Little Care space has already been initialized. Please sign in or enter your invite code.');
    }
    const userSnap = await tx.get(userRef);

    // 1. Global single-couple lock document (exact 5 keys)
    tx.set(pairingRef, {
      coupleId,
      bubuUid: uid,
      duduUid: null,
      locked: false,
      createdAt: serverTimestamp(),
    });

    // 2. Couple document (exact 5 keys)
    tx.set(coupleRef, {
      coupleId,
      bubuUid: uid,
      duduUid: null,
      status: 'pending',
      createdAt: serverTimestamp(),
    });

    // 3. User document (role='bubu', character='white')
    if (userSnap.exists()) {
      tx.update(userRef, {
        displayName: safeName,
        role: 'bubu',
        character: 'white',
        coupleId,
        updatedAt: serverTimestamp(),
      });
    } else {
      tx.set(userRef, {
        uid,
        displayName: safeName,
        role: 'bubu',
        character: 'white',
        coupleId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  });

  // Seed default preferences in a follow-up write (now that Bubu owns the couple)
  await setDoc(doc(db, 'couples', coupleId, 'settings', 'preferences'), {
    defaultGlassSizeMl: 250,
    dailyWaterGoalMl: 2000,
    mealSchedule: DEFAULT_MEAL_SCHEDULE,
    waterPresetsMl: DEFAULT_WATER_PRESETS_ML,
    theme: 'baby-pink',
    remindersEnabled: false,
    quietHoursStart: '22:30',
    quietHoursEnd: '07:30',
    updatedAt: serverTimestamp(),
  });

  return { coupleId, role: 'bubu', character: 'white', displayName: safeName };
}

/**
 * Generates a single-use random invite code valid for 48 hours (Bubu only).
 */
export async function createInvitationCode(coupleId, bubuUid) {
  ensureConfigured();
  // Revoke any previous active codes created by Bubu
  const activeSnap = await getDocs(
    query(
      collection(db, 'invitations'),
      where('createdByUid', '==', bubuUid),
      where('status', '==', 'active')
    )
  );
  for (const d of activeSnap.docs) {
    await updateDoc(doc(db, 'invitations', d.id), { status: 'revoked' }).catch(() => {});
  }

  const code = generateInviteCode();
  const expiresAt = Timestamp.fromDate(new Date(Date.now() + 48 * 60 * 60 * 1000));
  const inviteDoc = {
    code,
    coupleId,
    createdByUid: bubuUid,
    status: 'active',
    expiresAt,
    createdAt: serverTimestamp(),
    usedAt: null,
    usedByUid: null,
  };

  await setDoc(doc(db, 'invitations', code), inviteDoc);
  return { ...inviteDoc, expiresAtDate: expiresAt.toDate() };
}

export async function getActiveInvitation(bubuUid) {
  ensureConfigured();
  const snap = await getDocs(
    query(
      collection(db, 'invitations'),
      where('createdByUid', '==', bubuUid),
      where('status', '==', 'active')
    )
  );
  const now = Date.now();
  const valid = snap.docs
    .map((d) => d.data())
    .filter((inv) => inv.expiresAt?.toDate && inv.expiresAt.toDate().getTime() > now)
    .sort((a, b) => b.expiresAt.toMillis() - a.expiresAt.toMillis());
  return valid[0] || null;
}

export async function revokeInvitation(code) {
  ensureConfigured();
  await updateDoc(doc(db, 'invitations', normalizeInviteCode(code)), { status: 'revoked' });
}

/**
 * PHASE 2 OF PAIRING — Dudu joins atomically using Bubu's single-use invite code.
 * Updates invitations/{code}, appConfig/pairing, couples/{coupleId}, and users/{duduUid}.
 * Strictly matches firebase/firestore.rules cross-document atomic verification.
 */
export async function pairAsDuduWithInvite(user, rawCode, displayName = 'Dudu') {
  ensureConfigured();
  const code = normalizeInviteCode(rawCode);
  if (code.length < 10 || !/^[A-Z0-9_-]{10,40}$/.test(code)) {
    throw new Error('Please enter a valid invitation code (e.g. LC-XXXX-XXXX-XXXX).');
  }
  const uid = user.uid;
  const safeName = String(displayName || 'Dudu').trim().slice(0, 40) || 'Dudu';

  const inviteRef = doc(db, 'invitations', code);
  const pairingRef = doc(db, 'appConfig', 'pairing');
  const userRef = doc(db, 'users', uid);

  let pairedCoupleId = null;

  await runTransaction(db, async (tx) => {
    const inviteSnap = await tx.get(inviteRef);
    if (!inviteSnap.exists()) {
      throw new Error('Invitation code not found. Please double-check it with Bubu.');
    }
    const invite = inviteSnap.data();
    if (invite.status !== 'active') {
      throw new Error('This invitation code has already been used or revoked.');
    }
    const expMs = invite.expiresAt?.toMillis?.() || 0;
    if (expMs <= Date.now()) {
      throw new Error('This invitation code has expired. Please ask Bubu to generate a new one.');
    }
    if (invite.createdByUid === uid) {
      throw new Error('You cannot pair with your own invitation code. Please sign in with Dudu’s separate account.');
    }

    const pairingSnap = await tx.get(pairingRef);
    if (!pairingSnap.exists()) {
      throw new Error('Couple space is not initialized.');
    }
    const pairing = pairingSnap.data();
    if (pairing.locked || pairing.duduUid) {
      throw new Error('This Little Care space is already paired with two accounts.');
    }
    if (pairing.coupleId !== invite.coupleId) {
      throw new Error('Invitation code does not match this couple space.');
    }

    const coupleRef = doc(db, 'couples', invite.coupleId);
    const userSnap = await tx.get(userRef);
    pairedCoupleId = invite.coupleId;

    // 1. Consume single-use invite
    tx.update(inviteRef, {
      status: 'used',
      usedAt: serverTimestamp(),
      usedByUid: uid,
    });

    // 2. Lock global pairing singleton forever
    tx.update(pairingRef, {
      duduUid: uid,
      locked: true,
      pairedAt: serverTimestamp(),
      inviteCodeUsed: code,
    });

    // 3. Mark couple as paired
    tx.update(coupleRef, {
      duduUid: uid,
      status: 'paired',
      pairedAt: serverTimestamp(),
    });

    // 4. Assign Dudu role (brown character)
    if (userSnap.exists()) {
      tx.update(userRef, {
        displayName: safeName,
        role: 'dudu',
        character: 'brown',
        coupleId: invite.coupleId,
        updatedAt: serverTimestamp(),
      });
    } else {
      tx.set(userRef, {
        uid,
        displayName: safeName,
        role: 'dudu',
        character: 'brown',
        coupleId: invite.coupleId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  });

  return { coupleId: pairedCoupleId, role: 'dudu', character: 'brown', displayName: safeName };
}
