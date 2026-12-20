import { formatShortDay } from './dateIST';

/**
 * Derives accurate daily summary strictly from active activity documents.
 * Never relies on a drifting running total.
 */
export function computeDailySummary(dateIST, activities = []) {
  const active = activities.filter((a) => a.dateIST === dateIST && a.status !== 'deleted');
  const foods = active
    .filter((a) => a.type === 'food')
    .sort((a, b) => String(b.occurredAt || '').localeCompare(String(a.occurredAt || '')));
  const waters = active
    .filter((a) => a.type === 'water')
    .sort((a, b) => String(b.occurredAt || '').localeCompare(String(a.occurredAt || '')));

  const completedMeals = Array.from(new Set(foods.map((f) => f.mealType).filter(Boolean)));
  const waterTotalMl = waters.reduce((sum, w) => sum + (Number(w.quantityMl) || 0), 0);

  return {
    dateIST,
    foodCount: foods.length,
    completedMeals,
    waterCount: waters.length,
    waterTotalMl,
    lastFoodAt: foods[0]?.occurredAt || null,
    lastWaterAt: waters[0]?.occurredAt || null,
  };
}

/**
 * Computes weekly or monthly chart series from activities and date list.
 */
export function computeRangeStats(dates, activities = [], plannedMealIds = ['breakfast', 'lunch', 'snack', 'dinner']) {
  const byDate = new Map();
  dates.forEach((d) => byDate.set(d, []));
  activities.forEach((a) => {
    if (a.status === 'deleted') return;
    if (byDate.has(a.dateIST)) {
      byDate.get(a.dateIST).push(a);
    }
  });

  const plannedCount = plannedMealIds.length || 4;
  const days = dates.map((dateIST) => {
    const summary = computeDailySummary(dateIST, byDate.get(dateIST) || []);
    const plannedDone = plannedMealIds.filter((id) => summary.completedMeals.includes(id)).length;
    return {
      ...summary,
      label: formatShortDay(dateIST),
      dayNum: Number(dateIST.slice(8, 10)),
      plannedDone,
      plannedTotal: plannedCount,
      allPlannedComplete: plannedCount > 0 && plannedDone >= plannedCount,
    };
  });

  const daysWithLogs = days.filter((d) => d.foodCount > 0 || d.waterCount > 0);
  const totalWaterMl = days.reduce((s, d) => s + d.waterTotalMl, 0);
  const totalFoods = days.reduce((s, d) => s + d.foodCount, 0);
  const totalWaterEntries = days.reduce((s, d) => s + d.waterCount, 0);
  const completedDays = days.filter((d) => d.allPlannedComplete).length;
  const avgWaterMl = daysWithLogs.length > 0 ? Math.round(totalWaterMl / daysWithLogs.length) : 0;

  return {
    days,
    totalWaterMl,
    totalFoods,
    totalWaterEntries,
    completedDays,
    activeDays: daysWithLogs.length,
    avgWaterMl,
  };
}
