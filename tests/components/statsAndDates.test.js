import { describe, expect, it } from 'vitest';
import { getDateIST, shiftDateIST, getDateRangeIST, buildMonthGrid } from '../../src/utils/dateIST';
import { computeDailySummary, computeRangeStats } from '../../src/utils/stats';
import { generateInviteCode, normalizeInviteCode } from '../../src/utils/crypto';
import { isWithinQuietHours } from '../../src/services/notifications/notificationService';

describe('IST Date utilities', () => {
  it('formats UTC timestamp into Asia/Kolkata YYYY-MM-DD', () => {
    // 2026-12-19 20:00 UTC is 2026-12-20 01:30 IST
    expect(getDateIST(new Date('2026-12-19T20:00:00Z'))).toBe('2026-12-20');
  });

  it('shifts dates cleanly across month boundaries', () => {
    expect(shiftDateIST('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDateIST('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('builds a 7-day range ending on the given date', () => {
    const range = getDateRangeIST('2026-12-20', 7);
    expect(range).toHaveLength(7);
    expect(range[0]).toBe('2026-12-14');
    expect(range[6]).toBe('2026-12-20');
  });

  it('builds a full month grid with correct day count', () => {
    const grid = buildMonthGrid(2026, 11); // December 2026
    const days = grid.filter(Boolean);
    expect(days).toHaveLength(31);
    expect(days[0]).toBe('2026-12-01');
    expect(days[30]).toBe('2026-12-31');
  });
});

describe('Activity summary & range stats', () => {
  const sample = [
    { activityId: 'f1', type: 'food', mealType: 'breakfast', dateIST: '2026-12-20', occurredAt: '2026-12-20T03:00:00Z', status: 'active' },
    { activityId: 'f2', type: 'food', mealType: 'lunch', dateIST: '2026-12-20', occurredAt: '2026-12-20T07:30:00Z', status: 'active' },
    { activityId: 'f3', type: 'food', mealType: 'dinner', dateIST: '2026-12-20', occurredAt: '2026-12-20T15:00:00Z', status: 'deleted' },
    { activityId: 'w1', type: 'water', quantityMl: 250, dateIST: '2026-12-20', occurredAt: '2026-12-20T04:00:00Z', status: 'active' },
    { activityId: 'w2', type: 'water', quantityMl: 150, dateIST: '2026-12-20', occurredAt: '2026-12-20T06:00:00Z', status: 'active' },
    { activityId: 'w3', type: 'water', quantityMl: 500, dateIST: '2026-12-20', occurredAt: '2026-12-20T06:30:00Z', status: 'deleted' },
  ];

  it('excludes deleted activities from daily totals and meal completion', () => {
    const summary = computeDailySummary('2026-12-20', sample);
    expect(summary.foodCount).toBe(2);
    expect(summary.completedMeals).toEqual(expect.arrayContaining(['breakfast', 'lunch']));
    expect(summary.completedMeals).not.toContain('dinner');
    expect(summary.waterCount).toBe(2);
    expect(summary.waterTotalMl).toBe(400);
    expect(summary.lastWaterAt).toBe('2026-12-20T06:00:00Z');
  });

  it('computes accurate weekly averages over active days only', () => {
    const dates = getDateRangeIST('2026-12-20', 7);
    const stats = computeRangeStats(dates, sample, ['breakfast', 'lunch', 'snack', 'dinner']);
    expect(stats.activeDays).toBe(1);
    expect(stats.avgWaterMl).toBe(400);
    expect(stats.totalFoods).toBe(2);
    expect(stats.completedDays).toBe(0);
  });
});

describe('Invite codes & quiet hours', () => {
  it('generates valid high-entropy single-use invite codes', () => {
    const code = generateInviteCode();
    expect(code).toMatch(/^LC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(normalizeInviteCode(`  ${code.toLowerCase()}  `)).toBe(code);
  });

  it('evaluates overnight quiet hours accurately', () => {
    expect(isWithinQuietHours('22:30', '07:30', new Date('2026-12-20T23:00:00'))).toBe(true);
    expect(isWithinQuietHours('22:30', '07:30', new Date('2026-12-20T06:15:00'))).toBe(true);
    expect(isWithinQuietHours('22:30', '07:30', new Date('2026-12-20T14:00:00'))).toBe(false);
  });
});
