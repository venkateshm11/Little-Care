import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Heart, Loader2, Lock, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mapAuthError } from '../../services/auth/authService';
import { CharacterSlot } from '../../components/common/CharacterSlot';

export function AuthPage() {
  const { isFirebaseConfigured, signIn, register, resetPassword } = useAuth();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!isFirebaseConfigured) {
      setError('Please add your Firebase credentials to .env.local before signing in.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signIn(email, password);
      } else if (mode === 'signup') {
        await register(email, password, displayName || 'Member');
      } else {
        await resetPassword(email);
        setNotice('Password reset link sent! Please check your inbox.');
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-care-bg flex flex-col items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="w-full max-w-sm"
      >
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-4 mb-3">
            <motion.div initial={{ x: -16, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.1 }}>
              <CharacterSlot pose="bubu-idle" size={62} showLabel />
            </motion.div>
            <motion.div
              animate={{ scale: [1, 1.18, 1] }}
              transition={{ duration: 2.2, repeat: Infinity }}
              className="text-care-button"
            >
              <Heart size={22} fill="currentColor" />
            </motion.div>
            <motion.div initial={{ x: 16, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.15 }}>
              <CharacterSlot pose="dudu-idle" size={62} showLabel />
            </motion.div>
          </div>

          <h1 className="font-display text-3xl font-bold text-care-text tracking-tight">
            Little Care
          </h1>
          <p className="text-sm font-semibold text-care-muted mt-1">
            Bubu takes care. Dudu sends love.
          </p>
        </div>

        {/* Setup Warning if .env.local not configured */}
        {!isFirebaseConfigured && (
          <div className="mb-4 rounded-2xl bg-[#FFF6E5] border border-[#F2D59B] p-3.5 text-xs text-[#8C611B]">
            <p className="font-bold flex items-center gap-1.5 mb-1">
              <Sparkles size={14} /> Firebase setup required
            </p>
            <p className="leading-relaxed">
              Copy <code className="bg-white/70 px-1 rounded">.env.example</code> to{' '}
              <code className="bg-white/70 px-1 rounded">.env.local</code> and add your Firebase Web App config keys, then restart the dev server.
            </p>
          </div>
        )}

        {/* Auth Card */}
        <div className="care-card p-6">
          <div className="flex rounded-full bg-care-bg p-1 mb-5">
            {[
              { id: 'signin', label: 'Sign In' },
              { id: 'signup', label: 'Create Account' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError('');
                  setNotice('');
                }}
                className={`flex-1 py-2 rounded-full text-xs font-bold transition-all ${
                  mode === tab.id || (mode === 'reset' && tab.id === 'signin')
                    ? 'bg-white text-care-text shadow-sm'
                    : 'text-care-muted'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-bold text-care-text mb-1">
                  Display name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  maxLength={40}
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Bubu or Dudu"
                  className="care-input"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-bold text-care-text mb-1">
                Email
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-care-muted" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="care-input pl-10"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label htmlFor="auth-password" className="block text-xs font-bold text-care-text mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-care-muted" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="care-input pl-10"
                  />
                </div>
              </div>
            )}

            {error && (
              <p className="flex items-start gap-2 text-xs font-semibold text-[#BD4F73] bg-[#FFE7EE] px-3 py-2.5 rounded-2xl">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </p>
            )}

            {notice && (
              <p className="flex items-start gap-2 text-xs font-semibold text-[#3B8B59] bg-[#E9F8EE] px-3 py-2.5 rounded-2xl">
                <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                <span>{notice}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-care-button text-white font-display font-bold text-sm shadow-soft flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : mode === 'signin' ? (
                'Enter Little Care'
              ) : mode === 'signup' ? (
                'Create Private Account'
              ) : (
                'Send Reset Link'
              )}
            </button>
          </form>

          <div className="mt-4 text-center">
            {mode === 'signin' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError('');
                  setNotice('');
                }}
                className="text-xs font-semibold text-care-muted hover:text-care-button"
              >
                Forgot password?
              </button>
            ) : mode === 'reset' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                  setNotice('');
                }}
                className="text-xs font-semibold text-care-button"
              >
                Back to Sign In
              </button>
            ) : (
              <p className="text-[11px] text-care-muted leading-relaxed">
                Private space for exactly two accounts (Bubu &amp; Dudu). Unauthorized accounts are blocked by Firestore Security Rules.
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
