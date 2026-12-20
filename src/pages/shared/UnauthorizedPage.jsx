import { ShieldAlert, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function UnauthorizedPage() {
  const { logout } = useAuth();
  return (
    <div className="min-h-dvh bg-care-bg flex items-center justify-center p-5">
      <div className="w-full max-w-sm care-card p-6 text-center">
        <div className="w-14 h-14 mx-auto rounded-full bg-[#FFE7EE] text-[#BD4F73] flex items-center justify-center mb-3">
          <ShieldAlert size={26} />
        </div>
        <h1 className="font-display text-xl font-bold text-care-text">Private Space Full</h1>
        <p className="mt-2 text-xs text-care-muted leading-relaxed">
          This Little Care space is already securely paired to Bubu and Dudu&apos;s two authorized accounts. Additional accounts cannot join or read any data.
        </p>
        <button
          type="button"
          onClick={logout}
          className="mt-5 w-full py-3 rounded-full bg-care-button text-white font-bold text-sm flex items-center justify-center gap-2"
        >
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </div>
  );
}
