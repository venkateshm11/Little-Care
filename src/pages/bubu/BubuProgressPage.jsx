import { useMemo, useState } from 'react';
import { CalendarDays, Droplets, Sparkles, Utensils } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { MealsTrendChart, WaterTrendChart } from '../../components/charts/ProgressCharts';
import { CharacterSlot } from '../../components/common/CharacterSlot';
import { buildMonthGrid, formatMonthYear, getDateRangeIST } from '../../utils/dateIST';
import { computeDailySummary, computeRangeStats } from '../../utils/stats';

export function BubuProgressPage() {
  const { activeActivities, todayIST, preferences } = useData();
  const [range, setRange] = useState('weekly'); // 'daily' | 'weekly' | 'monthly'

  const plannedMealIds = useMemo(
    () => (preferences.mealSchedule || []).filter((m) => m.enabled !== false).map((m) => m.id),
    [preferences.mealSchedule]
  );

  const todaySummary = useMemo(
    () => computeDailySummary(todayIST, activeActivities),
    [todayIST, activeActivities]
  );

  const weeklyStats = useMemo(
    () => computeRangeStats(getDateRangeIST(todayIST, 7), activeActivities, plannedMealIds),
    [todayIST, activeActivities, plannedMealIds]
  );

  const [year, month] = useMemo(() => {
    const [y, m] = todayIST.split('-').map(Number);
    return [y, m - 1];
  }, [todayIST]);

  const monthDates = useMemo(
    () => buildMonthGrid(year, month).filter(Boolean),
    [year, month]
  );

  const monthlyStats = useMemo(
    () => computeRangeStats(monthDates, activeActivities, plannedMealIds),
    [monthDates, activeActivities, plannedMealIds]
  );

  const monthGrid = useMemo(() => buildMonthGrid(year, month), [year, month]);

  const plannedDoneToday = plannedMealIds.filter((id) =>
    todaySummary.completedMeals.includes(id)
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-care-text">Progress</h1>
          <p className="text-xs text-care-muted">Gentle patterns of your self-reported check-ins.</p>
        </div>
        <CharacterSlot pose="bubu-happy" size={44} showLabel={false} />
      </div>

      {/* Range Switcher */}
      <div className="flex rounded-full bg-white p-1 border border-care-primary/20 shadow-sm">
        {[
          { id: 'daily', label: 'Daily' },
          { id: 'weekly', label: 'Weekly' },
          { id: 'monthly', label: 'Monthly' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setRange(tab.id)}
            className={`flex-1 py-2 rounded-full text-xs font-bold transition-all ${
              range === tab.id ? 'bg-care-button text-white shadow-sm' : 'text-care-muted'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {range === 'daily' && (
        <div className="grid grid-cols-2 gap-3">
          <div className="care-card p-4">
            <Utensils size={18} className="text-care-button mb-2" />
            <p className="font-display text-2xl font-bold text-care-text">{todaySummary.foodCount}</p>
            <p className="text-[11px] text-care-muted font-semibold">Meals &amp; snacks logged</p>
          </div>
          <div className="care-card p-4">
            <Sparkles size={18} className="text-care-button mb-2" />
            <p className="font-display text-2xl font-bold text-care-text">
              {plannedDoneToday}/{plannedMealIds.length}
            </p>
            <p className="text-[11px] text-care-muted font-semibold">Planned meals completed</p>
          </div>
          <div className="care-card p-4">
            <Droplets size={18} className="text-[#56ADE2] mb-2" />
            <p className="font-display text-2xl font-bold text-[#2F7DAE]">
              {todaySummary.waterTotalMl} ml
            </p>
            <p className="text-[11px] text-care-muted font-semibold">Water logged today</p>
          </div>
          <div className="care-card p-4">
            <CalendarDays size={18} className="text-[#56ADE2] mb-2" />
            <p className="font-display text-2xl font-bold text-[#2F7DAE]">
              {todaySummary.waterCount}
            </p>
            <p className="text-[11px] text-care-muted font-semibold">Water check-ins</p>
          </div>
        </div>
      )}

      {range === 'weekly' && (
        <>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="care-card p-3.5 text-center">
              <p className="font-display text-xl font-bold text-[#2F7DAE]">{weeklyStats.avgWaterMl}</p>
              <p className="text-[10px] font-bold text-care-muted mt-0.5">Avg ml / active day</p>
            </div>
            <div className="care-card p-3.5 text-center">
              <p className="font-display text-xl font-bold text-care-button">{weeklyStats.totalFoods}</p>
              <p className="text-[10px] font-bold text-care-muted mt-0.5">Food check-ins</p>
            </div>
            <div className="care-card p-3.5 text-center">
              <p className="font-display text-xl font-bold text-care-text">
                {weeklyStats.completedDays}/7
              </p>
              <p className="text-[10px] font-bold text-care-muted mt-0.5">Full planned days</p>
            </div>
          </div>

          <section className="care-card p-4">
            <h2 className="font-display font-bold text-sm text-care-text mb-2">
              7-Day Water Check-Ins (ml)
            </h2>
            <WaterTrendChart days={weeklyStats.days} />
          </section>

          <section className="care-card p-4">
            <h2 className="font-display font-bold text-sm text-care-text mb-2">
              7-Day Meal Logging
            </h2>
            <MealsTrendChart days={weeklyStats.days} />
          </section>
        </>
      )}

      {range === 'monthly' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="care-card p-4">
              <p className="text-[11px] font-bold text-care-muted">Active check-in days</p>
              <p className="font-display text-2xl font-bold text-care-text mt-1">
                {monthlyStats.activeDays} days
              </p>
            </div>
            <div className="care-card p-4">
              <p className="text-[11px] font-bold text-care-muted">Total water logged</p>
              <p className="font-display text-2xl font-bold text-[#2F7DAE] mt-1">
                {(monthlyStats.totalWaterMl / 1000).toFixed(1)} L
              </p>
            </div>
          </div>

          <section className="care-card p-4">
            <h2 className="font-display font-bold text-sm text-care-text mb-3">
              {formatMonthYear(year, month)} Activity Map
            </h2>
            <div className="grid grid-cols-7 text-center text-[10px] font-bold text-care-muted mb-1">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <span key={`${d}-${i}`}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {monthGrid.map((dateStr, idx) => {
                if (!dateStr) return <span key={`m-empty-${idx}`} />;
                const dStats = monthlyStats.days.find((d) => d.dateIST === dateStr);
                const level = !dStats
                  ? 0
                  : dStats.allPlannedComplete
                    ? 3
                    : dStats.foodCount > 0 && dStats.waterCount > 0
                      ? 2
                      : dStats.foodCount > 0 || dStats.waterCount > 0
                        ? 1
                        : 0;
                const bg =
                  level === 3
                    ? 'bg-care-button text-white'
                    : level === 2
                      ? 'bg-[#F8C2D5] text-care-text'
                      : level === 1
                        ? 'bg-[#DCEFFF] text-[#2F7DAE]'
                        : 'bg-care-bg text-care-muted';
                return (
                  <div
                    key={dateStr}
                    title={`${dateStr}: ${dStats?.foodCount || 0} meals, ${dStats?.waterTotalMl || 0} ml`}
                    className={`h-9 rounded-xl flex items-center justify-center text-xs font-bold ${bg}`}
                  >
                    {Number(dateStr.slice(8, 10))}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      <p className="text-[11px] text-center text-care-muted px-3 leading-relaxed">
        Logged entries are gentle self-reported check-ins — not medical scores or measures of nutrition adequacy.
      </p>
    </div>
  );
}
