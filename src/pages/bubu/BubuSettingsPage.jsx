import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  KeyRound,
  LogOut,
  Plus,
  Save,
  Shield,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { THEMES } from '../../constants/theme';
import { createInvitationCode, getActiveInvitation, revokeInvitation } from '../../services/auth/authService';
import {
  getNotificationPermission,
  registerFcmDeviceToken,
  requestNotificationPermission,
} from '../../services/notifications/notificationService';
import { generateId } from '../../utils/crypto';

export function BubuSettingsPage() {
  const { user, profile, pairing, coupleId, changeDisplayName, logout } = useAuth();
  const { preferences, localUI, updateLocalUI, updatePreferences } = useData();

  const [displayName, setDisplayName] = useState(profile?.displayName || 'Bubu');
  const [glassSize, setGlassSize] = useState(preferences.defaultGlassSizeMl);
  const [waterGoal, setWaterGoal] = useState(preferences.dailyWaterGoalMl);
  const [mealSchedule, setMealSchedule] = useState(preferences.mealSchedule || []);
  const [newMealName, setNewMealName] = useState('');
  const [newMealTime, setNewMealTime] = useState('11:00');
  const [savedNotice, setSavedNotice] = useState('');
  const [notifPerm, setNotifPerm] = useState(getNotificationPermission());

  const [activeInvite, setActiveInvite] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setGlassSize(preferences.defaultGlassSizeMl);
    setWaterGoal(preferences.dailyWaterGoalMl);
    setMealSchedule(preferences.mealSchedule || []);
  }, [preferences.defaultGlassSizeMl, preferences.dailyWaterGoalMl, preferences.mealSchedule]);

  useEffect(() => {
    if (pairing && !pairing.locked && user?.uid) {
      getActiveInvitation(user.uid).then(setActiveInvite).catch(() => {});
    }
  }, [pairing, user?.uid]);

  const showSaved = (msg = 'Saved!') => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(''), 2200);
  };

  const handleSavePrefs = async () => {
    if (displayName.trim() && displayName.trim() !== profile?.displayName) {
      await changeDisplayName(displayName.trim());
    }
    await updatePreferences({
      defaultGlassSizeMl: Number(glassSize) || 250,
      dailyWaterGoalMl: Number(waterGoal) || 2000,
      mealSchedule,
    });
    showSaved('Preferences updated!');
  };

  const handleAddMeal = () => {
    if (!newMealName.trim()) return;
    setMealSchedule((prev) => [
      ...prev,
      {
        id: generateId('meal').slice(0, 14),
        label: newMealName.trim().slice(0, 30),
        time: newMealTime,
        enabled: true,
        iconKey: 'strawberry',
        isCustom: true,
      },
    ]);
    setNewMealName('');
  };

  const handleEnableNotifications = async () => {
    const res = await requestNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') {
      await updatePreferences({ remindersEnabled: true });
      await registerFcmDeviceToken(user?.uid);
      showSaved('Notifications enabled!');
    }
  };

  const handleGenerateInvite = async () => {
    if (!coupleId || !user?.uid) return;
    const inv = await createInvitationCode(coupleId, user.uid);
    setActiveInvite(inv);
    showSaved('New invite code ready!');
  };

  const handleCopyInvite = async () => {
    if (!activeInvite?.code) return;
    await navigator.clipboard.writeText(activeInvite.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-care-text">Settings</h1>
          <p className="text-xs text-care-muted">Customize your Little Care world.</p>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E9F8EE] text-[#3B8B59] text-xs font-bold">
            <Check size={13} /> {savedNotice}
          </span>
        )}
      </div>

      {/* Pairing Panel (only when Dudu hasn't joined yet) */}
      {pairing && !pairing.locked && (
        <section className="care-card p-4 border-2 border-dashed border-care-primary/50">
          <h2 className="font-display font-bold text-sm text-care-text flex items-center gap-1.5">
            <KeyRound size={16} className="text-care-button" /> Invite Dudu to Pair
          </h2>
          <p className="text-xs text-care-muted mt-1">
            Generate a single-use code for Dudu. Once paired, no other accounts can join.
          </p>
          {activeInvite?.code ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code className="px-3 py-2 rounded-xl bg-care-bg font-display font-bold tracking-widest text-sm text-care-text">
                {activeInvite.code}
              </code>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-care-soft text-xs font-bold text-care-text"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await revokeInvitation(activeInvite.code);
                  setActiveInvite(null);
                }}
                className="text-xs font-bold text-[#BD4F73] px-2 py-1"
              >
                Revoke
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGenerateInvite}
              className="mt-3 px-4 py-2 rounded-full bg-care-button text-white text-xs font-bold"
            >
              Generate Invite Code
            </button>
          )}
        </section>
      )}

      {/* Profile & Water Goals */}
      <section className="care-card p-4 space-y-3.5">
        <h2 className="font-display font-bold text-sm text-care-text">Profile &amp; Water Preferences</h2>
        <div>
          <label htmlFor="bubu-display-name" className="block text-xs font-bold text-care-text mb-1">
            Display name
          </label>
          <input
            id="bubu-display-name"
            type="text"
            maxLength={40}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="care-input"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="glass-size" className="block text-xs font-bold text-care-text mb-1">
              Default glass (ml)
            </label>
            <input
              id="glass-size"
              type="number"
              min={50}
              max={1500}
              value={glassSize}
              onChange={(e) => setGlassSize(e.target.value)}
              className="care-input"
            />
          </div>
          <div>
            <label htmlFor="water-goal" className="block text-xs font-bold text-care-text mb-1">
              Daily preference (ml)
            </label>
            <input
              id="water-goal"
              type="number"
              min={250}
              max={10000}
              step={50}
              value={waterGoal}
              onChange={(e) => setWaterGoal(e.target.value)}
              className="care-input"
            />
          </div>
        </div>
      </section>

      {/* Meal Schedule */}
      <section className="care-card p-4 space-y-3">
        <h2 className="font-display font-bold text-sm text-care-text">Meal Schedule</h2>
        <div className="space-y-2">
          {mealSchedule.map((meal, idx) => (
            <div key={meal.id} className="flex items-center gap-2 bg-care-bg/70 p-2 rounded-2xl">
              <input
                type="text"
                value={meal.label}
                onChange={(e) => {
                  const next = [...mealSchedule];
                  next[idx] = { ...meal, label: e.target.value };
                  setMealSchedule(next);
                }}
                className="care-input py-1.5 text-xs flex-1"
                aria-label="Meal label"
              />
              <input
                type="time"
                value={meal.time || '12:00'}
                onChange={(e) => {
                  const next = [...mealSchedule];
                  next[idx] = { ...meal, time: e.target.value };
                  setMealSchedule(next);
                }}
                className="care-input py-1.5 text-xs w-28"
                aria-label="Meal time"
              />
              {meal.isCustom && (
                <button
                  type="button"
                  onClick={() => setMealSchedule((prev) => prev.filter((m) => m.id !== meal.id))}
                  className="p-2 text-[#BD4F73]"
                  aria-label={`Remove ${meal.label}`}
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={newMealName}
            onChange={(e) => setNewMealName(e.target.value)}
            placeholder="Add custom meal (e.g. Pre-workout)"
            className="care-input py-2 text-xs flex-1"
          />
          <input
            type="time"
            value={newMealTime}
            onChange={(e) => setNewMealTime(e.target.value)}
            className="care-input py-2 text-xs w-24"
          />
          <button
            type="button"
            onClick={handleAddMeal}
            className="p-2.5 rounded-full bg-care-soft text-care-text"
            aria-label="Add custom meal"
          >
            <Plus size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleSavePrefs}
          className="w-full py-3 rounded-full bg-care-button text-white font-display font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm"
        >
          <Save size={16} /> Save Profile &amp; Schedule
        </button>
      </section>

      {/* Theme Switcher */}
      <section className="care-card p-4">
        <h2 className="font-display font-bold text-sm text-care-text mb-2.5">App Theme</h2>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={async () => {
                await updatePreferences({ theme: t.id });
                showSaved(`Theme: ${t.name}`);
              }}
              className={`p-2.5 rounded-2xl border text-center transition-all ${
                preferences.theme === t.id
                  ? 'border-care-button bg-care-bg shadow-sm'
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

      {/* Experience & Reminders */}
      <section className="care-card p-4 space-y-3">
        <h2 className="font-display font-bold text-sm text-care-text flex items-center gap-1.5">
          <Bell size={15} className="text-care-button" /> Reminders &amp; Experience
        </h2>

        <label className="flex items-center justify-between text-xs font-bold text-care-text cursor-pointer">
          <span>Decorative animations</span>
          <input
            type="checkbox"
            checked={localUI.animationsEnabled}
            onChange={(e) => updateLocalUI({ animationsEnabled: e.target.checked })}
            className="w-4 h-4 accent-[#EC83A9]"
          />
        </label>

        <label className="flex items-center justify-between text-xs font-bold text-care-text cursor-pointer">
          <span>Gentle chime sounds</span>
          <input
            type="checkbox"
            checked={localUI.soundEnabled}
            onChange={(e) => updateLocalUI({ soundEnabled: e.target.checked })}
            className="w-4 h-4 accent-[#EC83A9]"
          />
        </label>

        <label className="flex items-center justify-between text-xs font-bold text-care-text cursor-pointer">
          <span>Show placeholder artwork labels</span>
          <input
            type="checkbox"
            checked={localUI.showPlaceholderLabels}
            onChange={(e) => updateLocalUI({ showPlaceholderLabels: e.target.checked })}
            className="w-4 h-4 accent-[#EC83A9]"
          />
        </label>

        <div className="pt-2 border-t border-care-soft flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-care-text">Browser notifications</p>
            <p className="text-[11px] text-care-muted">Status: {notifPerm}</p>
          </div>
          <button
            type="button"
            onClick={handleEnableNotifications}
            className="px-3.5 py-1.5 rounded-full bg-care-soft text-care-text text-xs font-bold"
          >
            {notifPerm === 'granted' ? 'Enabled' : 'Allow'}
          </button>
        </div>
      </section>

      {/* Install & Privacy */}
      <section className="care-card p-4 space-y-2.5 text-xs text-care-muted">
        <p className="font-display font-bold text-sm text-care-text flex items-center gap-1.5">
          <Smartphone size={15} className="text-care-button" /> Install Little Care
        </p>
        <p className="leading-relaxed">
          On Android Chrome: tap menu (⋮) → <strong>Install app</strong>. On iPhone Safari: tap Share → <strong>Add to Home Screen</strong>.
        </p>
        <p className="pt-1 font-semibold flex items-center gap-1.5 text-care-text">
          <Shield size={14} className="text-[#4CA16C]" /> Protected by strict two-account Firestore Security Rules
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
