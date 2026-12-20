import { useState } from 'react';
import { Bell, Check, LogOut, Save, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { THEMES } from '../../constants/theme';
import {
  getNotificationPermission,
  registerFcmDeviceToken,
  requestNotificationPermission,
} from '../../services/notifications/notificationService';

export function DuduSettingsPage() {
  const { user, profile, changeDisplayName, logout } = useAuth();
  const { duduPreferences, localUI, updateLocalUI, updateDuduPreferences } = useData();
  const [displayName, setDisplayName] = useState(profile?.displayName || 'Dudu');
  const [savedNotice, setSavedNotice] = useState('');
  const [notifPerm, setNotifPerm] = useState(getNotificationPermission());

  const showSaved = (msg = 'Saved!') => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(''), 2200);
  };

  const handleEnableNotifications = async () => {
    const res = await requestNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') {
      await updateDuduPreferences({ notificationsEnabled: true });
      await registerFcmDeviceToken(user?.uid);
      showSaved('Notifications enabled!');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-care-text">Settings</h1>
          <p className="text-xs text-care-muted">Viewer account preferences for Dudu.</p>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E9F8EE] text-[#3B8B59] text-xs font-bold">
            <Check size={13} /> {savedNotice}
          </span>
        )}
      </div>

      {/* Profile */}
      <section className="care-card p-4 space-y-3">
        <h2 className="font-display font-bold text-sm text-care-text">Profile</h2>
        <div>
          <label htmlFor="dudu-display-name" className="block text-xs font-bold text-care-text mb-1">
            Display name
          </label>
          <input
            id="dudu-display-name"
            type="text"
            maxLength={40}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="care-input"
          />
        </div>
        <button
          type="button"
          onClick={async () => {
            if (displayName.trim()) {
              await changeDisplayName(displayName.trim());
              showSaved('Name updated!');
            }
          }}
          className="px-5 py-2.5 rounded-full bg-[#A67C63] text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Save size={14} /> Save Profile
        </button>
      </section>

      {/* Notifications */}
      <section className="care-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-sm text-care-text flex items-center gap-1.5">
              <Bell size={15} className="text-[#A67C63]" /> Notifications
            </h2>
            <p className="text-[11px] text-care-muted">Permission: {notifPerm}</p>
          </div>
          <button
            type="button"
            onClick={handleEnableNotifications}
            className="px-3.5 py-1.5 rounded-full bg-[#F3EAE4] text-[#7D5842] text-xs font-bold"
          >
            {notifPerm === 'granted' ? 'Enabled' : 'Allow'}
          </button>
        </div>

        <label className="flex items-center justify-between text-xs font-bold text-care-text cursor-pointer">
          <span>Bubu logged food</span>
          <input
            type="checkbox"
            checked={localUI.notifyFood}
            onChange={(e) => updateLocalUI({ notifyFood: e.target.checked })}
            className="w-4 h-4 accent-[#A67C63]"
          />
        </label>
        <label className="flex items-center justify-between text-xs font-bold text-care-text cursor-pointer">
          <span>Bubu logged water</span>
          <input
            type="checkbox"
            checked={localUI.notifyWater}
            onChange={(e) => updateLocalUI({ notifyWater: e.target.checked })}
            className="w-4 h-4 accent-[#A67C63]"
          />
        </label>
        <label className="flex items-center justify-between text-xs font-bold text-care-text cursor-pointer">
          <span>New message from Bubu</span>
          <input
            type="checkbox"
            checked={localUI.notifyMessages}
            onChange={(e) => updateLocalUI({ notifyMessages: e.target.checked })}
            className="w-4 h-4 accent-[#A67C63]"
          />
        </label>

        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-care-soft">
          <div>
            <label htmlFor="dudu-q-start" className="block text-[10px] font-bold text-care-muted mb-1">
              Quiet start
            </label>
            <input
              id="dudu-q-start"
              type="time"
              value={localUI.duduQuietStart}
              onChange={(e) => updateLocalUI({ duduQuietStart: e.target.value })}
              className="care-input py-1.5 text-xs"
            />
          </div>
          <div>
            <label htmlFor="dudu-q-end" className="block text-[10px] font-bold text-care-muted mb-1">
              Quiet end
            </label>
            <input
              id="dudu-q-end"
              type="time"
              value={localUI.duduQuietEnd}
              onChange={(e) => updateLocalUI({ duduQuietEnd: e.target.value })}
              className="care-input py-1.5 text-xs"
            />
          </div>
        </div>
      </section>

      {/* Theme */}
      <section className="care-card p-4">
        <h2 className="font-display font-bold text-sm text-care-text mb-2.5">App Theme</h2>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={async () => {
                await updateDuduPreferences({ theme: t.id });
                showSaved(`Theme: ${t.name}`);
              }}
              className={`p-2.5 rounded-2xl border text-center transition-all ${
                duduPreferences.theme === t.id
                  ? 'border-[#A67C63] bg-care-bg shadow-sm'
                  : 'border-care-primary/20 bg-white'
              }`}
            >
              <span
                className="block w-7 h-7 rounded-full mx-auto mb-1 border-2 border-white shadow-sm"
                style={{ background: t.swatch }}
              />
              <span className="text-[11px] font-bold text-care-text">{t.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Experience */}
      <section className="care-card p-4 space-y-3">
        <label className="flex items-center justify-between text-xs font-bold text-care-text cursor-pointer">
          <span>Decorative animations</span>
          <input
            type="checkbox"
            checked={localUI.animationsEnabled}
            onChange={(e) => updateLocalUI({ animationsEnabled: e.target.checked })}
            className="w-4 h-4 accent-[#A67C63]"
          />
        </label>
        <label className="flex items-center justify-between text-xs font-bold text-care-text cursor-pointer">
          <span>Show placeholder artwork labels</span>
          <input
            type="checkbox"
            checked={localUI.showPlaceholderLabels}
            onChange={(e) => updateLocalUI({ showPlaceholderLabels: e.target.checked })}
            className="w-4 h-4 accent-[#A67C63]"
          />
        </label>
        <p className="text-[11px] text-care-muted flex items-center gap-1.5 pt-2 border-t border-care-soft">
          <Shield size={13} className="text-[#4CA16C] shrink-0" />
          Read-only viewer role is strictly enforced by Firestore Security Rules.
        </p>
      </section>

      <button
        type="button"
        onClick={logout}
        className="w-full py-3.5 rounded-full bg-white border border-care-primary/35 text-[#BD4F73] font-display font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#FFE7EE] transition-colors"
      >
        <LogOut size={16} /> Logout
      </button>
    </div>
  );
}
