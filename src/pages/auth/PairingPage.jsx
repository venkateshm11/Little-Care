import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check, KeyRound, Loader2, LogOut, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { createInvitationCode, getActiveInvitation, mapAuthError } from '../../services/auth/authService';
import { CharacterSlot } from '../../components/common/CharacterSlot';

export function PairingPage() {
  const {
    user,
    profile,
    pairing,
    role,
    coupleId,
    initializeBubuSpace,
    pairDudu,
    logout,
    refreshAccountState,
  } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [inviteInput, setInviteInput] = useState('');
  const [activeInvite, setActiveInvite] = useState(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const spaceExists = Boolean(pairing);
  const isWaitingBubu = role === 'bubu' && pairing && !pairing.locked;

  useEffect(() => {
    if (isWaitingBubu && user?.uid) {
      getActiveInvitation(user.uid)
        .then((inv) => setActiveInvite(inv))
        .catch(() => {});
    }
  }, [isWaitingBubu, user?.uid]);

  const handleInitBubu = async () => {
    setBusy(true);
    setError('');
    try {
      await initializeBubuSpace(displayName || 'Bubu');
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateCode = async () => {
    if (!coupleId || !user?.uid) return;
    setBusy(true);
    setError('');
    try {
      const inv = await createInvitationCode(coupleId, user.uid);
      setActiveInvite(inv);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePairDudu = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await pairDudu(inviteInput, displayName || 'Dudu');
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    if (!activeInvite?.code) return;
    try {
      await navigator.clipboard.writeText(activeInvite.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="min-h-dvh bg-care-bg flex flex-col items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md care-card p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-xs font-bold text-care-button bg-care-soft px-3 py-1 rounded-full">
            <ShieldCheck size={14} /> Private Couple Setup
          </div>
          <button
            type="button"
            onClick={logout}
            className="text-xs font-bold text-care-muted hover:text-care-text flex items-center gap-1"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>

        {/* Case 1: Space not initialized yet — Bubu creates it */}
        {!spaceExists && (
          <div className="text-center">
            <CharacterSlot pose="bubu-idle" size={72} showLabel className="mb-3" />
            <h1 className="font-display text-2xl font-bold text-care-text">
              Welcome, Bubu! 🤍
            </h1>
            <p className="text-xs text-care-muted mt-1.5 leading-relaxed">
              Initialize the private Little Care space for you and Dudu. After this, you can generate a single-use invite code for Dudu.
            </p>

            <div className="mt-5 text-left">
              <label htmlFor="bubu-init-name" className="block text-xs font-bold text-care-text mb-1">
                Your name
              </label>
              <input
                id="bubu-init-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Bubu"
                className="care-input"
              />
            </div>

            {error && (
              <p className="mt-3 text-xs font-semibold text-[#BD4F73] bg-[#FFE7EE] px-3 py-2 rounded-xl">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleInitBubu}
              className="mt-5 w-full py-3.5 rounded-full bg-care-button text-white font-display font-bold text-sm shadow-soft flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {busy ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={16} />}
              Create Our Little Care Space
            </button>
          </div>
        )}

        {/* Case 2: Bubu initialized — can also share invite code right away */}
        {isWaitingBubu && (
          <div className="text-center">
            <CharacterSlot pose="bubu-happy" size={72} showLabel className="mb-3" />
            <h1 className="font-display text-2xl font-bold text-care-text">
              Invite Dudu 🤎
            </h1>
            <p className="text-xs text-care-muted mt-1 leading-relaxed">
              Share this single-use code privately with Dudu. Once he joins, pairing locks forever so no one else can enter.
            </p>

            {activeInvite?.code ? (
              <div className="mt-5 rounded-3xl bg-care-bg border-2 border-dashed border-care-primary/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-care-muted">
                  Single-use invite code
                </p>
                <p className="mt-1 font-display text-xl font-bold tracking-widest text-care-text select-all">
                  {activeInvite.code}
                </p>
                <div className="mt-3 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-xs font-bold text-care-text border border-care-primary/30 shadow-sm"
                  >
                    {copied ? <Check size={14} className="text-[#3B8B59]" /> : <Copy size={14} />}
                    {copied ? 'Copied!' : 'Copy Code'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleGenerateCode}
                    className="px-4 py-2 rounded-full bg-care-soft text-xs font-bold text-care-text"
                  >
                    New Code
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={handleGenerateCode}
                className="mt-5 w-full py-3 rounded-full bg-care-button text-white font-display font-bold text-sm shadow-soft flex items-center justify-center gap-2"
              >
                {busy ? <Loader2 size={18} className="animate-spin" /> : <KeyRound size={16} />}
                Generate Invite Code
              </button>
            )}

            {error && (
              <p className="mt-3 text-xs font-semibold text-[#BD4F73] bg-[#FFE7EE] px-3 py-2 rounded-xl">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={refreshAccountState}
              className="mt-4 w-full py-2.5 rounded-full bg-white border border-care-primary/30 text-xs font-bold text-care-text hover:bg-care-bg"
            >
              I&apos;ll continue to my home screen →
            </button>
          </div>
        )}

        {/* Case 3: Space exists, user is not Bubu, pairing still open — Dudu enters invite code */}
        {spaceExists && !pairing.locked && !role && (
          <form onSubmit={handlePairDudu} className="text-center">
            <CharacterSlot pose="dudu-idle" size={72} showLabel className="mb-3" />
            <h1 className="font-display text-2xl font-bold text-care-text">
              Join as Dudu 🤎
            </h1>
            <p className="text-xs text-care-muted mt-1 leading-relaxed">
              Enter the single-use invitation code generated by Bubu to securely link your viewer account.
            </p>

            <div className="mt-5 space-y-3 text-left">
              <div>
                <label htmlFor="dudu-name" className="block text-xs font-bold text-care-text mb-1">
                  Your display name
                </label>
                <input
                  id="dudu-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Dudu"
                  className="care-input"
                />
              </div>

              <div>
                <label htmlFor="invite-code" className="block text-xs font-bold text-care-text mb-1">
                  Invitation code
                </label>
                <input
                  id="invite-code"
                  type="text"
                  required
                  value={inviteInput}
                  onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                  placeholder="LC-XXXX-XXXX-XXXX"
                  className="care-input font-display font-bold tracking-widest text-center uppercase"
                />
              </div>
            </div>

            {error && (
              <p className="mt-3 text-xs font-semibold text-[#BD4F73] bg-[#FFE7EE] px-3 py-2 rounded-xl">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !inviteInput.trim()}
              className="mt-5 w-full py-3.5 rounded-full bg-[#A67C63] text-white font-display font-bold text-sm shadow-card flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {busy ? <Loader2 size={18} className="animate-spin" /> : <KeyRound size={16} />}
              Pair With Bubu
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
