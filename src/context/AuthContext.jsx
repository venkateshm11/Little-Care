import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../services/firebase/config';
import {
  fetchCouple,
  fetchPairingStatus,
  fetchUserProfile,
  initializeCoupleAsBubu,
  logoutUser,
  pairAsDuduWithInvite,
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
  updateDisplayName,
} from '../services/auth/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [pairing, setPairing] = useState(null);
  const [couple, setCouple] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const refreshAccountState = useCallback(async (firebaseUser) => {
    if (!firebaseUser) {
      setProfile(null);
      setPairing(null);
      setCouple(null);
      return;
    }

    try {
      const [userProf, pairingDoc] = await Promise.all([
        fetchUserProfile(firebaseUser.uid).catch(() => null),
        fetchPairingStatus().catch(() => null),
      ]);
      setProfile(userProf);
      setPairing(pairingDoc);

      const coupleId = userProf?.coupleId || null;
      if (coupleId) {
        const coupleDoc = await fetchCouple(coupleId).catch(() => null);
        setCouple(coupleDoc);
      } else {
        setCouple(null);
      }
      setAuthError(null);
    } catch (err) {
      setAuthError(err?.message || 'Could not load your Little Care account.');
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return () => {};
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await refreshAccountState(firebaseUser);
      } else {
        setProfile(null);
        setPairing(null);
        setCouple(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [refreshAccountState]);

  // Keep pairing state live so Bubu immediately sees Dudu pair (and partnerUid updates without refresh)
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user) return () => {};
    const unsub = onSnapshot(
      doc(db, 'appConfig', 'pairing'),
      (snap) => {
        if (snap.exists()) {
          setPairing(snap.data());
        }
      },
      () => {}
    );
    return () => unsub();
  }, [user]);

  const signIn = useCallback(async (email, password) => {
    const signedIn = await signInWithEmail(email, password);
    await refreshAccountState(signedIn);
    return signedIn;
  }, [refreshAccountState]);

  const register = useCallback(async (email, password, displayName) => {
    const created = await registerWithEmail(email, password, displayName);
    await refreshAccountState(created);
    return created;
  }, [refreshAccountState]);

  const initializeBubuSpace = useCallback(async (displayName) => {
    if (!user) throw new Error('Please sign in first.');
    const result = await initializeCoupleAsBubu(user, displayName);
    await refreshAccountState(user);
    return result;
  }, [user, refreshAccountState]);

  const pairDudu = useCallback(async (inviteCode, displayName) => {
    if (!user) throw new Error('Please sign in first.');
    const result = await pairAsDuduWithInvite(user, inviteCode, displayName);
    await refreshAccountState(user);
    return result;
  }, [user, refreshAccountState]);

  const changeDisplayName = useCallback(async (newName) => {
    if (!user) return;
    const saved = await updateDisplayName(user.uid, newName);
    setProfile((prev) => (prev ? { ...prev, displayName: saved } : prev));
    return saved;
  }, [user]);

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setProfile(null);
    setPairing(null);
    setCouple(null);
  }, []);

  const resetPassword = useCallback(async (email) => {
    await sendPasswordReset(email);
  }, []);

  const isPairedCoupleMember = Boolean(
    user &&
      profile?.coupleId &&
      (profile.role === 'bubu' || profile.role === 'dudu') &&
      pairing &&
      (pairing.bubuUid === user.uid || pairing.duduUid === user.uid)
  );

  const isUnauthorizedExtraUser = Boolean(
    user &&
      pairing?.locked &&
      pairing.bubuUid !== user.uid &&
      pairing.duduUid !== user.uid
  );

  const value = {
    isFirebaseConfigured,
    user,
    profile,
    pairing,
    couple,
    loading,
    authError,
    isPairedCoupleMember,
    isUnauthorizedExtraUser,
    role: profile?.role || null,
    coupleId: profile?.coupleId || null,
    partnerUid:
      profile?.role === 'bubu'
        ? couple?.duduUid || pairing?.duduUid || null
        : profile?.role === 'dudu'
          ? couple?.bubuUid || pairing?.bubuUid || null
          : null,
    signIn,
    register,
    initializeBubuSpace,
    pairDudu,
    changeDisplayName,
    logout,
    resetPassword,
    refreshAccountState: () => refreshAccountState(user),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
