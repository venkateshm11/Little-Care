import { useMemo, useState } from 'react';
import { CalendarClock, Droplets, Utensils } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { ActivityTimelineItem } from '../../components/cards/ActivityTimelineItem';
import { MealsTrendChart, WaterTrendChart } from '../../components/charts/ProgressCharts';
import {
  buildMonthGrid,
  formatDisplayDate,
  formatMonthYear,
  getDateRangeIST,
  shiftDateIST,
} from '../../utils/dateIST';
import { computeDailySummary, computeRangeStats } from '../../utils/stats';

export function DuduHistoryPage() {
  const { activities, activeActivities, todayIST, preferences } = useData();
  const [view, setView] = useState('day'); // 'day' | 'weekly' | 'monthly'
  const [selectedDate, setSelectedDate] = useState(todayIST);
  const [filter, setFilter] = useState('all');

  const plannedMealIds = useMemo(
    () => (preferences.mealSchedule || []).filter((m) => m.enabled !== false).map((m) => m.id),
    [preferences.mealSchedule]
  );

  const dayEntries = useMemo(() => {
    return activities
      .filter((a) => a.dateIST === selectedDate)
      .filter((a) => {
        if (filter === 'food') return a.type === 'food';
        if (filter === 'water') return a.type === 'water';
        return true;
      })
      .sort((a, b) => String(b.occurredAt || '').localeCompare(String(a.occurredAt || '')));
  }, [activities, selectedDate, filter]);

  const daySummary = useMemo(
    () => computeDailySummary(selectedDate, activities),
    [selectedDate, activities]
  );

  const weeklyStats = useMemo(
    () => computeRangeStats(getDateRangeIST(todayIST, 7), activeActivities, plannedMealIds),
    [todayIST, activeActivities, plannedMealIds]
  );

  const [year, month] = useMemo(() => {
    const [y, m] = todayIST.split('-').map(Number);
    return [y, m - 1];
  }, [todayIST]);

  const monthlyStats = useMemo(
    () => computeRangeStats(buildMonthGrid(year, month).filter(Boolean), activeActivities, plannedMealIds),
    [year, month, activeActivities, plannedMealIds]
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold text-care-text flex items-center gap-2">
          <CalendarClock size={22} className="text-[#A67C63]" /> History &amp; Reports
        </h1>
        <p className="text-xs text-care-muted">Browse Bubu&apos;s past check-ins (read-only).</p>
      </div>

      {/* View Switcher */}
      <div className="flex rounded-full bg-white p-1 border border-care-primary/20 shadow-sm">
        {[
          { id: 'day', label: 'Daily' },
          { id: 'weekly', label: 'Weekly' },
          { id: 'monthly', label: 'Monthly' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setView(tab.id)}
            className={`flex-1 py-2 rounded-full text-xs font-bold transition-all ${
              view === tab.id ? 'bg-[#A67C63] text-white shadow-sm' : 'text-care-muted'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {view === 'day' && (
        <section className="care-card p-4 space-y-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate(todayIST)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                selectedDate === todayIST ? 'bg-[#A67C63] text-white' : 'bg-care-bg text-care-text'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDateIST(todayIST, -1))}
              className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                selectedDate === shiftDateIST(todayIST, -1) ? 'bg-[#A67C63] text-white' : 'bg-care-bg text-care-text'
              }`}
            >
              Yesterday
            </button>
            <input
              type="date"
              max={todayIST}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="care-input py-1.5 text-xs w-auto flex-1 min-w-[140px]"
              aria-label="Choose date"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#FFF4F8] p-3 flex items-center gap-2">
              <Utensils size={16} className="text-care-button" />
              <div>
                <p className="font-display font-bold text-base text-care-text">{daySummary.foodCount}</p>
                <p className="text-[10px] font-bold text-care-muted">Meals logged</p>
              </div>
            </div>
            <div className="rounded-2xl bg-[#EEF7FF] p-3 flex items-center gap-2">
              <Droplets size={16} className="text-[#56ADE2]" />
              <div>
                <p className="font-display font-bold text-base text-[#2F7DAE]">
                  {daySummary.waterTotalMl} ml
                </p>
                <p className="text-[10px] font-bold text-care-muted">{daySummary.waterCount} glasses</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <p className="font-display font-bold text-sm text-care-text">
              {formatDisplayDate(selectedDate)}
            </p>
            <div className="flex gap-1.5">
              {['all', 'food', 'water'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${
                    filter === f ? 'bg-care-soft text-care-text' : 'text-care-muted'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {dayEntries.length === 0 ? (
            <p className="text-xs text-center text-care-muted py-6 bg-care-bg/60 rounded-2xl">
              No records found for this date.
            </p>
          ) : (
            <div className="space-y-2.5">
              {dayEntries.map((act) => (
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
      )}

      {view === 'weekly' && (
        <>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="care-card p-3.5 text-center">
              <p className="font-display text-xl font-bold text-[#2F7DAE]">{weeklyStats.avgWaterMl}</p>
              <p className="text-[10px] font-bold text-care-muted">Avg ml / day</p>
            </div>
            <div className="care-card p-3.5 text-center">
              <p className="font-display text-xl font-bold text-care-button">{weeklyStats.totalFoods}</p>
              <p className="text-[10px] font-bold text-care-muted">Food logs</p>
            </div>
            <div className="care-card p-3.5 text-center">
              <p className="font-display text-xl font-bold text-care-text">
                {weeklyStats.completedDays}/7
              </p>
              <p className="text-[10px] font-bold text-care-muted">Complete days</p>
            </div>
          </div>
          <div className="care-card p-4">
            <h2 className="font-display font-bold text-sm text-care-text mb-2">7-Day Water</h2>
            <WaterTrendChart days={weeklyStats.days} />
          </div>
          <div className="care-card p-4">
            <h2 className="font-display font-bold text-sm text-care-text mb-2">7-Day Food</h2>
            <MealsTrendChart days={weeklyStats.days} />
          </div>
        </>
      )}

      {view === 'monthly' && (
        <div className="care-card p-4 space-y-3">
          <h2 className="font-display font-bold text-base text-care-text">
            {formatMonthYear(year, month)}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#FFF4F8] p-3.5">
              <p className="font-display text-xl font-bold text-care-text">{monthlyStats.totalFoods}</p>
              <p className="text-[11px] font-bold text-care-muted">Total food check-ins</p>
            </div>
            <div className="rounded-2xl bg-[#EEF7FF] p-3.5">
              <p className="font-display text-xl font-bold text-[#2F7DAE]">
                {(monthlyStats.totalWaterMl / 1000).toFixed(1)} L
              </p>
              <p className="text-[11px] font-bold text-care-muted">Total water logged</p>
            </div>
          </div>
          <p className="text-xs text-care-muted">
            Active on <strong>{monthlyStats.activeDays}</strong> days this month, with{' '}
            <strong>{monthlyStats.completedDays}</strong> days completing all planned meal check-ins.
          </p>
        </div>
      )}
    </div>
  );
}
