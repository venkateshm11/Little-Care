import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  runTransaction,
  serverTimestamp,
  Timestamp,
  collection,
  getDocs,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'demo-little-care';
const COUPLE_ID = 'lc_couple_0001';
const INVITE_CODE = 'LC-TEST-9876-ABCD';
const BUBU_UID = 'uid_bubu_owner';
const DUDU_UID = 'uid_dudu_viewer';
const STRANGER_UID = 'uid_stranger_third';

let testEnv;

function makeActivity(overrides = {}) {
  return {
    activityId: 'food_test_001',
    coupleId: COUPLE_ID,
    userId: BUBU_UID,
    type: 'food',
    mealType: 'breakfast',
    quantityMl: null,
    description: 'Idli and sambar',
    customMealLabel: null,
    photoUrl: null,
    photoData: null,
    dateIST: '2026-12-20',
    occurredAt: '2026-12-20T08:30:00+05:30',
    clientCreatedAt: '2026-12-20T08:30:00+05:30',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    status: 'active',
    isRetrospective: false,
    editCount: 0,
    source: 'online',
    lastCorrectedAt: null,
    correctionNote: null,
    ...overrides,
  };
}

async function seedPairedCouple() {
  const bubuDb = testEnv.authenticatedContext(BUBU_UID).firestore();
  const duduDb = testEnv.authenticatedContext(DUDU_UID).firestore();

  // 1. Bubu atomic setup
  await runTransaction(bubuDb, async (tx) => {
    tx.set(doc(bubuDb, 'appConfig', 'pairing'), {
      coupleId: COUPLE_ID,
      bubuUid: BUBU_UID,
      duduUid: null,
      locked: false,
      createdAt: serverTimestamp(),
    });
    tx.set(doc(bubuDb, 'couples', COUPLE_ID), {
      coupleId: COUPLE_ID,
      bubuUid: BUBU_UID,
      duduUid: null,
      status: 'pending',
      createdAt: serverTimestamp(),
    });
    tx.set(doc(bubuDb, 'users', BUBU_UID), {
      uid: BUBU_UID,
      displayName: 'Bubu',
      role: 'bubu',
      character: 'white',
      coupleId: COUPLE_ID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  // 2. Bubu creates invite code
  await setDoc(doc(bubuDb, 'invitations', INVITE_CODE), {
    code: INVITE_CODE,
    coupleId: COUPLE_ID,
    createdByUid: BUBU_UID,
    status: 'active',
    expiresAt: Timestamp.fromDate(new Date(Date.now() + 24 * 60 * 60 * 1000)),
    createdAt: serverTimestamp(),
    usedAt: null,
    usedByUid: null,
  });

  // 3. Dudu atomic pairing
  await runTransaction(duduDb, async (tx) => {
    tx.update(doc(duduDb, 'invitations', INVITE_CODE), {
      status: 'used',
      usedAt: serverTimestamp(),
      usedByUid: DUDU_UID,
    });
    tx.update(doc(duduDb, 'appConfig', 'pairing'), {
      duduUid: DUDU_UID,
      locked: true,
      pairedAt: serverTimestamp(),
      inviteCodeUsed: INVITE_CODE,
    });
    tx.update(doc(duduDb, 'couples', COUPLE_ID), {
      duduUid: DUDU_UID,
      status: 'paired',
      pairedAt: serverTimestamp(),
    });
    tx.set(doc(duduDb, 'users', DUDU_UID), {
      uid: DUDU_UID,
      displayName: 'Dudu',
      role: 'dudu',
      character: 'brown',
      coupleId: COUPLE_ID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  return { bubuDb, duduDb };
}

beforeAll(async () => {
  const rules = readFileSync(resolve('firebase/firestore.rules'), 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules },
  });
});

afterAll(async () => {
  if (testEnv) await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

describe('Little Care Firestore Security Rules', () => {
  it('denies all unauthenticated access', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'appConfig', 'pairing')));
    await assertFails(getDoc(doc(anonDb, 'couples', COUPLE_ID)));
    await assertFails(getDocs(collection(anonDb, 'couples', COUPLE_ID, 'activities')));
    await assertFails(setDoc(doc(anonDb, 'couples', COUPLE_ID, 'activities', 'x1'), makeActivity({ activityId: 'x1' })));
  });

  it('allows full atomic Bubu setup and Dudu single-use invite pairing, then blocks a 3rd user', async () => {
    await assertSucceeds(seedPairedCouple());

    const strangerDb = testEnv.authenticatedContext(STRANGER_UID).firestore();

    // 3rd user cannot read couple data or user profiles
    await assertFails(getDoc(doc(strangerDb, 'couples', COUPLE_ID)));
    await assertFails(getDoc(doc(strangerDb, 'users', BUBU_UID)));
    await assertFails(getDocs(collection(strangerDb, 'users')));

    // 3rd user cannot overwrite pairing lock or reuse invite
    await assertFails(
      updateDoc(doc(strangerDb, 'appConfig', 'pairing'), {
        duduUid: STRANGER_UID,
        locked: true,
      })
    );
    await assertFails(
      setDoc(doc(strangerDb, 'couples', 'lc_hijack_999'), {
        coupleId: 'lc_hijack_999',
        bubuUid: STRANGER_UID,
        duduUid: null,
        status: 'pending',
        createdAt: serverTimestamp(),
      })
    );
  });

  it('prevents Dudu from pairing without an active invite code', async () => {
    const bubuDb = testEnv.authenticatedContext(BUBU_UID).firestore();
    const duduDb = testEnv.authenticatedContext(DUDU_UID).firestore();

    await runTransaction(bubuDb, async (tx) => {
      tx.set(doc(bubuDb, 'appConfig', 'pairing'), {
        coupleId: COUPLE_ID,
        bubuUid: BUBU_UID,
        duduUid: null,
        locked: false,
        createdAt: serverTimestamp(),
      });
      tx.set(doc(bubuDb, 'couples', COUPLE_ID), {
        coupleId: COUPLE_ID,
        bubuUid: BUBU_UID,
        duduUid: null,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      tx.set(doc(bubuDb, 'users', BUBU_UID), {
        uid: BUBU_UID,
        displayName: 'Bubu',
        role: 'bubu',
        character: 'white',
        coupleId: COUPLE_ID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await assertFails(
      runTransaction(duduDb, async (tx) => {
        tx.update(doc(duduDb, 'appConfig', 'pairing'), {
          duduUid: DUDU_UID,
          locked: true,
          pairedAt: serverTimestamp(),
          inviteCodeUsed: 'LC-FAKE-0000-0000',
        });
        tx.update(doc(duduDb, 'couples', COUPLE_ID), {
          duduUid: DUDU_UID,
          status: 'paired',
          pairedAt: serverTimestamp(),
        });
        tx.set(doc(duduDb, 'users', DUDU_UID), {
          uid: DUDU_UID,
          displayName: 'Dudu',
          role: 'dudu',
          character: 'brown',
          coupleId: COUPLE_ID,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      })
    );
  });

  it('enforces Bubu write access and Dudu strictly read-only access on activities', async () => {
    const { bubuDb, duduDb } = await seedPairedCouple();

    // Bubu creates food activity
    await assertSucceeds(
      setDoc(doc(bubuDb, 'couples', COUPLE_ID, 'activities', 'food_test_001'), makeActivity())
    );

    // Bubu creates valid water activity
    await assertSucceeds(
      setDoc(
        doc(bubuDb, 'couples', COUPLE_ID, 'activities', 'wtr_test_001'),
        makeActivity({
          activityId: 'wtr_test_001',
          type: 'water',
          mealType: null,
          quantityMl: 250,
          description: '',
        })
      )
    );

    // Bubu rejects invalid water quantity & invalid type
    await assertFails(
      setDoc(
        doc(bubuDb, 'couples', COUPLE_ID, 'activities', 'wtr_bad_001'),
        makeActivity({
          activityId: 'wtr_bad_001',
          type: 'water',
          mealType: null,
          quantityMl: 9999,
        })
      )
    );
    await assertFails(
      setDoc(
        doc(bubuDb, 'couples', COUPLE_ID, 'activities', 'bad_type_001'),
        makeActivity({
          activityId: 'bad_type_001',
          type: 'sleep',
        })
      )
    );

    // Dudu CAN read
    await assertSucceeds(getDoc(doc(duduDb, 'couples', COUPLE_ID, 'activities', 'food_test_001')));
    await assertSucceeds(getDocs(collection(duduDb, 'couples', COUPLE_ID, 'activities')));

    // Dudu CANNOT create, update, or delete activities
    await assertFails(
      setDoc(
        doc(duduDb, 'couples', COUPLE_ID, 'activities', 'dudu_fake_001'),
        makeActivity({ activityId: 'dudu_fake_001', userId: DUDU_UID })
      )
    );
    await assertFails(
      updateDoc(doc(duduDb, 'couples', COUPLE_ID, 'activities', 'food_test_001'), {
        description: 'Tampered',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(deleteDoc(doc(duduDb, 'couples', COUPLE_ID, 'activities', 'food_test_001')));

    // Bubu CANNOT hard-delete (must soft-delete via status='deleted')
    await assertFails(deleteDoc(doc(bubuDb, 'couples', COUPLE_ID, 'activities', 'food_test_001')));
  });

  it('prevents Dudu from escalating role, changing coupleId, or editing Bubu preferences', async () => {
    const { bubuDb, duduDb } = await seedPairedCouple();

    await assertFails(
      updateDoc(doc(duduDb, 'users', DUDU_UID), {
        role: 'bubu',
        character: 'white',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(duduDb, 'users', DUDU_UID), {
        coupleId: 'other_couple_123',
        updatedAt: serverTimestamp(),
      })
    );

    // Bubu writes preferences; Dudu cannot
    const prefs = {
      defaultGlassSizeMl: 250,
      dailyWaterGoalMl: 2000,
      mealSchedule: [],
      waterPresetsMl: [100, 200, 250],
      theme: 'baby-pink',
      updatedAt: serverTimestamp(),
    };
    await assertSucceeds(setDoc(doc(bubuDb, 'couples', COUPLE_ID, 'settings', 'preferences'), prefs));
    await assertFails(setDoc(doc(duduDb, 'couples', COUPLE_ID, 'settings', 'preferences'), prefs));
  });

  it('protects audit logs as append-only and supports secure couple messaging', async () => {
    const { bubuDb, duduDb } = await seedPairedCouple();
    const strangerDb = testEnv.authenticatedContext(STRANGER_UID).firestore();

    // Audit log: Bubu creates, nobody can update or delete
    const logRef = doc(bubuDb, 'couples', COUPLE_ID, 'auditLogs', 'log_001');
    await assertSucceeds(
      setDoc(logRef, {
        logId: 'log_001',
        coupleId: COUPLE_ID,
        activityId: 'food_test_001',
        actorUid: BUBU_UID,
        action: 'create',
        note: null,
        createdAt: serverTimestamp(),
      })
    );
    await assertFails(updateDoc(logRef, { note: 'Modified' }));
    await assertFails(deleteDoc(logRef));

    // Dudu sends caring message to Bubu
    await assertSucceeds(
      setDoc(doc(duduDb, 'couples', COUPLE_ID, 'messages', 'msg_001'), {
        messageId: 'msg_001',
        coupleId: COUPLE_ID,
        senderUid: DUDU_UID,
        senderRole: 'dudu',
        receiverUid: BUBU_UID,
        message: 'Good job, my Bubu!',
        kind: 'preset',
        readAt: null,
        clientCreatedAt: '2026-12-20T09:00:00+05:30',
        createdAt: serverTimestamp(),
      })
    );

    // Bubu can mark it read once; stranger cannot read
    await assertSucceeds(
      updateDoc(doc(bubuDb, 'couples', COUPLE_ID, 'messages', 'msg_001'), {
        readAt: serverTimestamp(),
      })
    );
    await assertFails(getDoc(doc(strangerDb, 'couples', COUPLE_ID, 'messages', 'msg_001')));
  });

  it('reproduces real app signup (role:null user docs first) then Bubu init + Dudu pairing via tx.update', async () => {
    const bubuDb = testEnv.authenticatedContext(BUBU_UID).firestore();
    const duduDb = testEnv.authenticatedContext(DUDU_UID).firestore();

    // Exact registerWithEmail() step for BOTH users
    await assertSucceeds(
      setDoc(doc(bubuDb, 'users', BUBU_UID), {
        uid: BUBU_UID,
        displayName: 'Bubu',
        role: null,
        character: null,
        coupleId: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      setDoc(doc(duduDb, 'users', DUDU_UID), {
        uid: DUDU_UID,
        displayName: 'Dudu',
        role: null,
        character: null,
        coupleId: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // Exact initializeCoupleAsBubu()
    await assertSucceeds(
      runTransaction(bubuDb, async (tx) => {
        const userSnap = await tx.get(doc(bubuDb, 'users', BUBU_UID));
        if (!userSnap.exists()) throw new Error('missing bubu');
        tx.set(doc(bubuDb, 'appConfig', 'pairing'), {
          coupleId: COUPLE_ID,
          bubuUid: BUBU_UID,
          duduUid: null,
          locked: false,
          createdAt: serverTimestamp(),
        });
        tx.set(doc(bubuDb, 'couples', COUPLE_ID), {
          coupleId: COUPLE_ID,
          bubuUid: BUBU_UID,
          duduUid: null,
          status: 'pending',
          createdAt: serverTimestamp(),
        });
        tx.update(doc(bubuDb, 'users', BUBU_UID), {
          displayName: 'Bubu',
          role: 'bubu',
          character: 'white',
          coupleId: COUPLE_ID,
          updatedAt: serverTimestamp(),
        });
      })
    );

    // Exact createInvitationCode()
    await assertSucceeds(
      setDoc(doc(bubuDb, 'invitations', INVITE_CODE), {
        code: INVITE_CODE,
        coupleId: COUPLE_ID,
        createdByUid: BUBU_UID,
        status: 'active',
        expiresAt: Timestamp.fromDate(new Date(Date.now() + 48 * 60 * 60 * 1000)),
        createdAt: serverTimestamp(),
        usedAt: null,
        usedByUid: null,
      })
    );

    // Exact pairAsDuduWithInvite() (no pre-pairing get on couples/{coupleId})
    await assertSucceeds(
      runTransaction(duduDb, async (tx) => {
        const inviteSnap = await tx.get(doc(duduDb, 'invitations', INVITE_CODE));
        const pairingSnap = await tx.get(doc(duduDb, 'appConfig', 'pairing'));
        const userSnap = await tx.get(doc(duduDb, 'users', DUDU_UID));
        if (!inviteSnap.exists() || !pairingSnap.exists() || !userSnap.exists()) {
          throw new Error('missing docs');
        }
        tx.update(doc(duduDb, 'invitations', INVITE_CODE), {
          status: 'used',
          usedAt: serverTimestamp(),
          usedByUid: DUDU_UID,
        });
        tx.update(doc(duduDb, 'appConfig', 'pairing'), {
          duduUid: DUDU_UID,
          locked: true,
          pairedAt: serverTimestamp(),
          inviteCodeUsed: INVITE_CODE,
        });
        tx.update(doc(duduDb, 'couples', COUPLE_ID), {
          duduUid: DUDU_UID,
          status: 'paired',
          pairedAt: serverTimestamp(),
        });
        tx.update(doc(duduDb, 'users', DUDU_UID), {
          displayName: 'Dudu',
          role: 'dudu',
          character: 'brown',
          coupleId: COUPLE_ID,
          updatedAt: serverTimestamp(),
        });
      })
    );

    // Bubu sends a message -> Dudu reads it via exact app query (orderBy clientCreatedAt desc) & marks read
    await assertSucceeds(
      setDoc(doc(bubuDb, 'couples', COUPLE_ID, 'messages', 'msg_bubu_001'), {
        messageId: 'msg_bubu_001',
        coupleId: COUPLE_ID,
        senderUid: BUBU_UID,
        senderRole: 'bubu',
        receiverUid: DUDU_UID,
        message: 'Just ate, Dudu! 🤍',
        kind: 'preset',
        readAt: null,
        clientCreatedAt: '2026-12-20T15:10:00.000Z',
        createdAt: serverTimestamp(),
      })
    );

    const { query, orderBy, limit } = await import('firebase/firestore');
    const duduMsgSnap = await assertSucceeds(
      getDocs(
        query(
          collection(duduDb, 'couples', COUPLE_ID, 'messages'),
          orderBy('clientCreatedAt', 'desc'),
          limit(80)
        )
      )
    );
    if (duduMsgSnap.size !== 1 || duduMsgSnap.docs[0].data().message !== 'Just ate, Dudu! 🤍') {
      throw new Error(`Expected Dudu to see Bubu message, got size=${duduMsgSnap.size}`);
    }

    await assertSucceeds(
      updateDoc(doc(duduDb, 'couples', COUPLE_ID, 'messages', 'msg_bubu_001'), {
        readAt: serverTimestamp(),
      })
    );
  });
});
