const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Returns YYYY-MM-DD in Asia/Kolkata (IST).
 */
export function getDateIST(dateInput = new Date()) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return getDateIST(new Date());
  }
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

/**
 * Formats an ISO string, Date, or Firestore Timestamp to e.g. "8:30 AM" in IST.
 */
export function formatTimeIST(input) {
  if (!input) return '—';
  const date = toDateSafe(input);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Formats YYYY-MM-DD into a cozy readable label e.g. "Sun, 20 Dec 2026".
 */
export function formatDisplayDate(dateIST) {
  if (!dateIST) return '';
  const [y, m, d] = dateIST.split('-').map(Number);
  const utcNoon = new Date(Date.UTC(y, m - 1, d, 6, 30, 0));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(utcNoon);
}

export function formatShortDay(dateIST) {
  if (!dateIST) return '';
  const [y, m, d] = dateIST.split('-').map(Number);
  const utcNoon = new Date(Date.UTC(y, m - 1, d, 6, 30, 0));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    weekday: 'short',
  }).format(utcNoon);
}

export function formatMonthYear(year, monthIndex0) {
  const utcNoon = new Date(Date.UTC(year, monthIndex0, 15, 6, 30, 0));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    month: 'long',
    year: 'numeric',
  }).format(utcNoon);
}

/**
 * Adds/subtracts calendar days from a YYYY-MM-DD string.
 */
export function shiftDateIST(dateIST, deltaDays) {
  const [y, m, d] = dateIST.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 6, 30, 0));
  return getDateIST(dt);
}

/**
 * Returns an array of YYYY-MM-DD strings ending at endDateIST (inclusive).
 */
export function getDateRangeIST(endDateIST, count) {
  const dates = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    dates.push(shiftDateIST(endDateIST, -i));
  }
  return dates;
}

/**
 * Returns current IST hour (0-23).
 */
export function getCurrentHourIST(now = new Date()) {
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST_TIMEZONE,
    hour: '2-digit',
    hour12: false,
  }).format(now);
  return Number(formatted) % 24;
}

/**
 * Converts a local HTML datetime-local input value (treated as IST) to ISO string.
 */
export function istDateTimeToISO(dateIST, timeHHMM) {
  const safeTime = timeHHMM && /^\d{2}:\d{2}$/.test(timeHHMM) ? timeHHMM : '12:00';
  return `${dateIST}T${safeTime}:00+05:30`;
}

/**
 * Extracts HH:MM in IST from an ISO string or Date.
 */
export function getTimeInputIST(input = new Date()) {
  const date = toDateSafe(input) || new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return parts;
}

export function formatRelativeTime(input) {
  const date = toDateSafe(input);
  if (!date) return '';
  const diffSec = Math.round((Date.now() - date.getTime()) / 1000);
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay}d ago`;
}

export function toDateSafe(input) {
  if (!input) return null;
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  if (typeof input?.toDate === 'function') return input.toDate();
  if (typeof input?.seconds === 'number') return new Date(input.seconds * 1000);
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Returns YYYY-MM-DD cells for a calendar grid (Monday-first or Sunday-first).
 */
export function buildMonthGrid(year, monthIndex0) {
  const firstDay = new Date(Date.UTC(year, monthIndex0, 1, 6, 30, 0));
  const lastDay = new Date(Date.UTC(year, monthIndex0 + 1, 0, 6, 30, 0));
  const startWeekday = firstDay.getUTCDay(); // 0=Sun
  const totalDays = lastDay.getUTCDate();

  const cells = [];
  for (let i = 0; i < startWeekday; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= totalDays; d += 1) {
    const mm = String(monthIndex0 + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    cells.push(`${year}-${mm}-${dd}`);
  }
  return cells;
}

export function isNightTimeIST() {
  const hour = getCurrentHourIST();
  return hour >= 21 || hour < 5;
}
