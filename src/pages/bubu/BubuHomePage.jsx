import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Droplets,
  Edit3,
  MessageCircleHeart,
  Plus,
  Settings,
  Utensils,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { BUBU_CARING_GREETINGS, FOOD_CELEBRATION_LINES, WATER_CELEBRATION_LINES } from '../../constants/messages';
import { CharacterSlot } from '../../components/common/CharacterSlot';
import { CircularActionButton } from '../../components/buttons/CircularActionButton';
import { WaterGlass } from '../../components/animations/WaterGlass';
import { FloatingHearts } from '../../components/animations/FloatingHearts';
import { CelebrationOverlay } from '../../components/animations/CelebrationOverlay';
import { GoodnightCard } from '../../components/animations/GoodnightCard';
import { MealIcon, getIconKeyForMeal } from '../../components/common/MealIcon';
import { FoodLogSheet } from '../../components/modals/FoodLogSheet';
import { WaterLogSheet } from '../../components/modals/WaterLogSheet';
import { EditActivitySheet } from '../../components/modals/EditActivitySheet';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { formatDisplayDate, formatTimeIST, isNightTimeIST } from '../../utils/dateIST';
import { playSoftChime } from '../../utils/haptics';

export function BubuHomePage() {
  const { profile } = useAuth();
  const {
    activeActivities,
    todayIST,
    todaySummary,
    preferences,
    messages,
    unreadMessageCount,
    activitiesLoading,
    logFood,
    logWater,
    editActivity,
    deleteActivity,
  } = useData();

  const [greetingIdx, setGreetingIdx] = useState(0);
  const [foodOpen, setFoodOpen] = useState(false);
  const [initialMealType, setInitialMealType] = useState(null);
  const [waterOpen, setWaterOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);
  const [heartsKey, setHeartsKey] = useState(0);
  const [heartsMode, setHeartsMode] = useState('food');
  const [celebration, setCelebration] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setGreetingIdx((i) => (i + 1) % BUBU_CARING_GREETINGS.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const todayFoods = useMemo(
    () => activeActivities.filter((a) => a.dateIST === todayIST && a.type === 'food'),
    [activeActivities, todayIST]
  );

  const todayWaters = useMemo(
    () => activeActivities.filter((a) => a.dateIST === todayIST && a.type === 'water'),
    [activeActivities, todayIST]
  );

  const plannedMeals = useMemo(
    () => (preferences.mealSchedule || []).filter((m) => m.enabled !== false),
    [preferences.mealSchedule]
  );

  const completedPlannedCount = plannedMeals.filter((m) =>
    todayFoods.some((f) => f.mealType === m.id)
  ).length;

  const extraMeals = todayFoods.filter((f) => !plannedMeals.some((m) => m.id === f.mealType));

  const latestDuduMessage = useMemo(
    () => [...messages].reverse().find((m) => m.senderRole === 'dudu') || null,
    [messages]
  );

  const waterPct = Math.min(
    100,
    Math.round((todaySummary.waterTotalMl / Math.max(250, preferences.dailyWaterGoalMl)) * 100)
  );

  const allPlannedDone = plannedMeals.length > 0 && completedPlannedCount >= plannedMeals.length;

  const handleFoodSubmit = async (payload) => {
    const result = await logFood(payload);
    setHeartsMode('food');
    setHeartsKey((k) => k + 1);
    playSoftChime(preferences.soundEnabled, 'food');
    const line = FOOD_CELEBRATION_LINES[Math.floor(Math.random() * FOOD_CELEBRATION_LINES.length)];
    setCelebration({
      kind: 'food',
      title: 'Yum! Food logged! 🍓',
      subtitle: line,
      syncState: result.syncState,
    });
  };

  const handleWaterSubmit = async (payload) => {
    const result = await logWater(payload);
    setHeartsMode('water');
    setHeartsKey((k) => k + 1);
    playSoftChime(preferences.soundEnabled, 'water');
    const line = WATER_CELEBRATION_LINES[Math.floor(Math.random() * WATER_CELEBRATION_LINES.length)];
    setCelebration({
      kind: 'water',
      title: `+${payload.quantityMl} ml logged! 💧`,
      subtitle: line,
      syncState: result.syncState,
    });
  };

  return (
    <div className="space-y-4">
      <FloatingHearts triggerKey={heartsKey} mode={heartsMode} />
      <CelebrationOverlay
        celebration={celebration}
        showPlaceholderLabels={preferences.showPlaceholderLabels}
        onClose={() => setCelebration(null)}
      />

      {/* Header */}
      <header className="care-card p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <CharacterSlot
            pose={allPlannedDone ? 'bubu-happy' : 'bubu-idle'}
            size={56}
            showLabel={preferences.showPlaceholderLabels}
          />
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-care-text truncate">
              Hiii {profile?.displayName || 'Bubu'}! ❤️
            </h1>
            <p className="text-[11px] font-bold text-care-muted">{formatDisplayDate(todayIST)}</p>
            <motion.p
              key={greetingIdx}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs font-semibold text-care-button mt-0.5 truncate"
            >
              {BUBU_CARING_GREETINGS[greetingIdx]}
            </motion.p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            to="/bubu/messages"
            aria-label="Open messages from Dudu"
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
            to="/bubu/settings"
            aria-label="Settings"
            className="p-2.5 rounded-full bg-care-bg text-care-text hover:bg-care-soft transition-colors lg:hidden"
          >
            <Settings size={20} />
          </Link>
        </div>
      </header>

      {/* Two Large Circular Action Buttons */}
      <section aria-label="Quick check-in buttons" className="care-card py-5 px-4">
        <div className="flex items-center justify-center gap-6 sm:gap-10">
          <CircularActionButton
            variant="food"
            label="I ATE! 🍓"
            subtitle="Log my food"
            testId="btn-log-food"
            icon={<CharacterSlot pose="bubu-eating" size={56} showLabel={false} animate={false} />}
            onClick={() => {
              setInitialMealType(null);
              setFoodOpen(true);
            }}
          />
          <CircularActionButton
            variant="water"
            label="WATER! 💧"
            subtitle="I drank water"
            testId="btn-log-water"
            icon={<CharacterSlot pose="bubu-drinking" size={56} showLabel={false} animate={false} />}
            onClick={() => setWaterOpen(true)}
          />
        </div>
        <p className="text-center text-[11px] font-semibold text-care-muted mt-3.5">
          Tap a big button to check in — takes just two taps!
        </p>
      </section>

      {/* Sweet note preview from Dudu */}
      {latestDuduMessage && (
        <Link
          to="/bubu/messages"
          className="flex items-center gap-3 rounded-3xl bg-[#F8EFEA] border border-[#E5D3C8] px-4 py-3 hover:bg-[#F3E6DE] transition-colors"
        >
          <CharacterSlot pose="dudu-love" size={38} showLabel={false} />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#9A7158]">
              Latest note from Dudu 🤎
            </p>
            <p className="text-xs font-bold text-[#684B58] truncate">{latestDuduMessage.message}</p>
          </div>
          <span className="text-[10px] font-bold text-[#9A7158] shrink-0">Reply →</span>
        </Link>
      )}

      {/* A. FOOD TRACKER */}
      <section className="care-card p-4 sm:p-5" aria-label="Today's meals">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-display text-base font-bold text-care-text">Today&apos;s Food</h2>
            <p className="text-[11px] text-care-muted">
              {completedPlannedCount} of {plannedMeals.length} planned check-ins
              {extraMeals.length > 0 ? ` · +${extraMeals.length} extra` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setInitialMealType('other');
              setFoodOpen(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-care-soft text-care-text text-xs font-bold hover:opacity-90"
          >
            <Plus size={14} /> Extra
          </button>
        </div>

        {/* Soft Meal Progress Bar */}
        <div className="h-2.5 w-full rounded-full bg-care-bg overflow-hidden mb-4">
          <motion.div
            initial={{ width: 0 }}
            animate={{
              width: `${plannedMeals.length ? Math.round((completedPlannedCount / plannedMeals.length) * 100) : 0}%`,
            }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            className="h-full rounded-full bg-gradient-to-r from-[#F4A6C1] to-[#EC83A9]"
          />
        </div>

        {activitiesLoading ? (
          <div className="space-y-2.5">
            <LoadingSkeleton className="h-14" />
            <LoadingSkeleton className="h-14" />
          </div>
        ) : (
          <div className="space-y-2.5">
            {plannedMeals.map((meal) => {
              const matching = todayFoods.filter((f) => f.mealType === meal.id);
              const latest = matching[0];
              const isDone = Boolean(latest);

              return (
                <div
                  key={meal.id}
                  className={`flex items-center gap-3 p-3 rounded-2xl border transition-colors ${
                    isDone
                      ? 'bg-[#FFF7FA] border-care-primary/40'
                      : 'bg-care-bg/55 border-dashed border-care-primary/25'
                  }`}
                >
                  <MealIcon
                    iconKey={meal.iconKey || getIconKeyForMeal(meal.id)}
                    size={18}
                    boxSize={40}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-display font-bold text-sm text-care-text truncate">
                        {meal.label}
                      </p>
                      {isDone && (
                        <CheckCircle2 size={15} className="text-[#4CA16C] shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-care-muted truncate">
                      {isDone
                        ? `Logged at ${formatTimeIST(latest.occurredAt)}${latest.description ? ` · ${latest.description}` : ''}`
                        : `Planned around ${meal.time || '—'}`}
                    </p>
                  </div>

                  {isDone ? (
                    <button
                      type="button"
                      onClick={() => setEditingActivity(latest)}
                      aria-label={`Edit ${meal.label}`}
                      className="p-2 rounded-full bg-white text-care-muted hover:text-care-button border border-care-primary/20"
                    >
                      <Edit3 size={15} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setInitialMealType(meal.id);
                        setFoodOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-full bg-care-button text-white text-xs font-bold shadow-sm active:scale-95 transition-transform"
                    >
                      Log
                    </button>
                  )}
                </div>
              );
            })}

            {extraMeals.length > 0 && (
              <div className="pt-1 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-care-muted">
                  Additional food check-ins
                </p>
                {extraMeals.map((meal) => (
                  <div
                    key={meal.activityId}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-care-bg/60 border border-care-primary/20"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-care-text truncate">
                        {meal.customMealLabel || meal.mealType || 'Other food'}
                        {meal.description ? ` · ${meal.description}` : ''}
                      </p>
                      <p className="text-[10px] text-care-muted">{formatTimeIST(meal.occurredAt)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingActivity(meal)}
                      className="p-1.5 rounded-full text-care-muted hover:text-care-button"
                      aria-label="Edit extra food"
                    >
                      <Edit3 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {allPlannedDone && (
          <div className="mt-3.5 rounded-2xl bg-[#FFF3F8] border border-care-primary/30 px-3.5 py-2.5 text-center">
            <p className="text-xs font-bold text-care-button">
              All planned meal check-ins logged today! So proud of you, Bubu! ✨
            </p>
          </div>
        )}
      </section>

      {/* B. WATER TRACKER */}
      <section className="care-card p-4 sm:p-5" aria-label="Today's water">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-base font-bold text-care-text">Today&apos;s Water</h2>
            <p className="mt-1 font-display text-2xl font-bold text-[#2F7DAE]">
              {todaySummary.waterTotalMl}{' '}
              <span className="text-sm font-semibold text-care-muted">
                / {preferences.dailyWaterGoalMl} ml
              </span>
            </p>
            <p className="text-[11px] text-care-muted mt-0.5">
              {todaySummary.waterCount} {todaySummary.waterCount === 1 ? 'glass' : 'glasses'} logged
              {todaySummary.lastWaterAt ? ` · Last at ${formatTimeIST(todaySummary.lastWaterAt)}` : ''}
            </p>

            {/* Progress bar */}
            <div className="mt-3 h-2.5 w-full rounded-full bg-[#EAF6FF] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${waterPct}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                className="h-full rounded-full bg-gradient-to-r from-[#85C9F2] to-[#56ADE2]"
              />
            </div>

            <button
              type="button"
              onClick={() => setWaterOpen(true)}
              className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#DCEFFF] text-[#2B76A5] text-xs font-bold hover:bg-[#CBE6FC] transition-colors"
            >
              <Droplets size={14} /> + {preferences.defaultGlassSizeMl} ml
            </button>
          </div>

          <WaterGlass
            currentMl={todaySummary.waterTotalMl}
            goalMl={preferences.dailyWaterGoalMl}
            size={84}
          />
        </div>

        {/* Recent water entries */}
        {todayWaters.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#E6F3FC]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-care-muted mb-2">
              Recent water check-ins
            </p>
            <div className="flex flex-wrap gap-2">
              {todayWaters.slice(0, 6).map((w) => (
                <button
                  key={w.activityId}
                  type="button"
                  onClick={() => setEditingActivity(w)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F1F9FF] border border-[#C6E3F8] text-[11px] font-bold text-[#2F7DAE] hover:bg-[#E1F2FE]"
                >
                  <Droplets size={11} />
                  {w.quantityMl} ml · {formatTimeIST(w.occurredAt)}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Goodnight Card at night */}
      {isNightTimeIST() && <GoodnightCard showPlaceholderLabels={preferences.showPlaceholderLabels} />}

      {/* Modals / Sheets */}
      <FoodLogSheet
        isOpen={foodOpen}
        onClose={() => setFoodOpen(false)}
        mealSchedule={plannedMeals}
        initialMealType={initialMealType}
        onSubmit={handleFoodSubmit}
      />

      <WaterLogSheet
        isOpen={waterOpen}
        onClose={() => setWaterOpen(false)}
        defaultGlassSizeMl={preferences.defaultGlassSizeMl}
        presetsMl={preferences.waterPresetsMl}
        onSubmit={handleWaterSubmit}
      />

      <EditActivitySheet
        activity={editingActivity}
        isOpen={Boolean(editingActivity)}
        onClose={() => setEditingActivity(null)}
        mealSchedule={plannedMeals}
        onSave={editActivity}
        onDelete={deleteActivity}
      />
    </div>
  );
}
