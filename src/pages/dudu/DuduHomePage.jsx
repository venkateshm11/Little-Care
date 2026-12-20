import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Droplets,
  Heart,
  MessageCircleHeart,
  Radio,
  Settings,
  Utensils,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { DUDU_QUICK_MESSAGES } from '../../constants/messages';
import { CharacterSlot } from '../../components/common/CharacterSlot';
import { WaterGlass } from '../../components/animations/WaterGlass';
import { ActivityTimelineItem } from '../../components/cards/ActivityTimelineItem';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { formatDisplayDate, formatRelativeTime, formatTimeIST } from '../../utils/dateIST';
import { formatMealLabel } from '../../components/common/MealIcon';

export function DuduHomePage() {
  const { profile, partnerUid } = useAuth();
  const {
    activeActivities,
    todayIST,
    todaySummary,
    preferences,
    activitiesLoading,
    isOnline,
    syncMeta,
    messages,
    unreadMessageCount,
    sendMessage,
  } = useData();

  const [sentToast, setSentToast] = useState('');
  const [sending, setSending] = useState(false);

  const plannedMeals = useMemo(
    () => (preferences.mealSchedule || []).filter((m) => m.enabled !== false),
    [preferences.mealSchedule]
  );

  const plannedDone = plannedMeals.filter((m) =>
    todaySummary.completedMeals.includes(m.id)
  ).length;

  const todayTimeline = useMemo(
    () => activeActivities.filter((a) => a.dateIST === todayIST),
    [activeActivities, todayIST]
  );

  const latestActivity = activeActivities[0] || null;
  const liveConnected = isOnline && !syncMeta.error;

  const latestBubuMessage = useMemo(
    () => [...messages].reverse().find((m) => m.senderRole === 'bubu') || null,
    [messages]
  );

  const handleQuickLove = async (text) => {
    if (!partnerUid || sending) return;
    setSending(true);
    try {
      await sendMessage(text, 'preset');
      setSentToast('Sent to Bubu! ❤️');
      setTimeout(() => setSentToast(''), 2200);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="care-card p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <CharacterSlot
            pose="dudu-idle"
            size={56}
            showLabel={preferences.showPlaceholderLabels}
          />
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-care-text truncate">
              Hello {profile?.displayName || 'Dudu'} 🤎
            </h1>
            <p className="text-[11px] font-bold text-care-muted">{formatDisplayDate(todayIST)}</p>
            <div className="mt-1 flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  liveConnected
                    ? 'bg-[#E9F8EE] text-[#3B8B59]'
                    : 'bg-[#F0ECFF] text-[#6A58A6]'
                }`}
              >
                {liveConnected ? <Radio size={11} /> : <WifiOff size={11} />}
                {liveConnected ? 'Live sync on' : 'Reconnecting...'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            to="/dudu/messages"
            aria-label="Open couple messages"
            className="relative p-2.5 rounded-full bg-care-bg text-care-button hover:bg-care-soft transition-colors"
          >
            <MessageCircleHeart size={20} />
            {unreadMessageCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-care-button text-white text-[9px] font-bold flex items-center justify-center">
                {unreadMessageCount}
              </span>
            )}
          </Link>
          <Link
            to="/dudu/settings"
            aria-label="Settings"
            className="p-2.5 rounded-full bg-care-bg text-care-text hover:bg-care-soft transition-colors lg:hidden"
          >
            <Settings size={20} />
          </Link>
        </div>
      </header>

      {/* Bubu's Latest Activity Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-[#FFF7FA] to-[#F6EDE7] border border-[#E7D4C9] p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <CharacterSlot
            pose={latestActivity?.type === 'water' ? 'bubu-drinking' : latestActivity ? 'bubu-eating' : 'bubu-idle'}
            size={44}
            showLabel={false}
          />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#9A7158]">
              Bubu&apos;s latest check-in
            </p>
            {latestActivity ? (
              <p className="font-display font-bold text-sm text-care-text truncate">
                {latestActivity.type === 'food'
                  ? `${formatMealLabel(latestActivity, preferences.mealSchedule)} logged`
                  : `Drank ${latestActivity.quantityMl} ml water`}
                <span className="font-body font-semibold text-xs text-care-muted ml-1.5">
                  · {formatRelativeTime(latestActivity.occurredAt)}
                </span>
              </p>
            ) : (
              <p className="text-xs font-semibold text-care-muted">
                No check-ins recorded yet today.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Latest Note from Bubu Preview */}
      {latestBubuMessage && (
        <Link
          to="/dudu/messages"
          className="flex items-center gap-3 rounded-3xl bg-[#FFF4F8] border border-care-primary/35 px-4 py-3 hover:bg-care-soft/60 transition-colors"
        >
          <CharacterSlot pose="bubu-happy" size={38} showLabel={false} />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wide text-care-button">
              Latest note from Bubu 🤍
            </p>
            <p className="text-xs font-bold text-care-text truncate">{latestBubuMessage.message}</p>
          </div>
          <span className="text-[10px] font-bold text-care-button shrink-0">Reply →</span>
        </Link>
      )}

      {/* Main Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Food Card */}
        <div className="care-card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-care-muted">Food Today</span>
            <div className="w-8 h-8 rounded-xl bg-[#FFE4EC] text-care-button flex items-center justify-center">
              <Utensils size={16} />
            </div>
          </div>
          <p className="font-display text-2xl font-bold text-care-text">
            {plannedDone}{' '}
            <span className="text-sm font-semibold text-care-muted">
              / {plannedMeals.length} planned
            </span>
          </p>
          <p className="text-xs text-care-muted mt-1">
            {todaySummary.foodCount} total {todaySummary.foodCount === 1 ? 'entry' : 'entries'}
          </p>
          <p className="text-[11px] font-semibold text-care-button mt-2">
            Last food: {todaySummary.lastFoodAt ? formatTimeIST(todaySummary.lastFoodAt) : 'Not logged yet'}
          </p>
        </div>

        {/* Water Card */}
        <div className="care-card p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <Droplets size={15} className="text-[#56ADE2]" />
              <span className="text-xs font-bold text-care-muted">Water Today</span>
            </div>
            <p className="font-display text-2xl font-bold text-[#2F7DAE]">
              {todaySummary.waterTotalMl}{' '}
              <span className="text-xs font-semibold text-care-muted">ml</span>
            </p>
            <p className="text-xs text-care-muted mt-0.5">
              {todaySummary.waterCount} {todaySummary.waterCount === 1 ? 'glass' : 'glasses'}
            </p>
            <p className="text-[11px] font-semibold text-[#3F89B8] mt-2">
              Last sip: {todaySummary.lastWaterAt ? formatTimeIST(todaySummary.lastWaterAt) : 'Not logged yet'}
            </p>
          </div>
          <WaterGlass
            currentMl={todaySummary.waterTotalMl}
            goalMl={preferences.dailyWaterGoalMl}
            size={64}
          />
        </div>
      </section>

      {/* Send Love Quick Bar */}
      <section className="care-card p-4">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="font-display font-bold text-sm text-care-text flex items-center gap-1.5">
            <Heart size={15} className="text-care-button fill-care-button" /> Send a Caring Note
          </h2>
          {sentToast && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3B8B59]">
              <Check size={12} /> {sentToast}
            </span>
          )}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {DUDU_QUICK_MESSAGES.map((line) => (
            <button
              key={line}
              type="button"
              disabled={sending || !partnerUid}
              onClick={() => handleQuickLove(line)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-care-bg border border-care-primary/30 text-[11px] font-bold text-care-text hover:bg-care-soft transition-colors disabled:opacity-50"
            >
              {line}
            </button>
          ))}
        </div>
      </section>

      {/* Today's Real-Time Activity Timeline */}
      <section className="care-card p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-base text-care-text">Today&apos;s Timeline</h2>
          <Link to="/dudu/activity" className="text-xs font-bold text-care-button">
            See all →
          </Link>
        </div>

        {activitiesLoading ? (
          <div className="space-y-2.5">
            <LoadingSkeleton className="h-16" />
            <LoadingSkeleton className="h-16" />
          </div>
        ) : todayTimeline.length === 0 ? (
          <div className="text-center py-7 rounded-2xl bg-care-bg/60">
            <CharacterSlot pose="bubu-idle" size={48} showLabel={false} className="mb-2" />
            <p className="font-display font-bold text-sm text-care-text">
              Waiting for Bubu&apos;s first check-in today
            </p>
            <p className="text-xs text-care-muted mt-0.5">
              This timeline updates automatically in real time.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {todayTimeline.map((act) => (
              <ActivityTimelineItem
                key={act.activityId}
                activity={act}
                mealSchedule={preferences.mealSchedule}
                canEdit={false}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
