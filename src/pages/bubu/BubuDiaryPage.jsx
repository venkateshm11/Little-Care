import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Droplets, History, Utensils } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { ActivityTimelineItem } from '../../components/cards/ActivityTimelineItem';
import { EditActivitySheet } from '../../components/modals/EditActivitySheet';
import { CharacterSlot } from '../../components/common/CharacterSlot';
import {
  buildMonthGrid,
  formatDisplayDate,
  formatMonthYear,
  formatTimeIST,
} from '../../utils/dateIST';
import { computeDailySummary } from '../../utils/stats';

export function BubuDiaryPage() {
  const {
    activities,
    auditLogs,
    todayIST,
    preferences,
    editActivity,
    deleteActivity,
  } = useData();

  const [selectedDate, setSelectedDate] = useState(todayIST);
  const [filter, setFilter] = useState('all'); // 'all' | 'food' | 'water'
  const [showHistory, setShowHistory] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);

  const [viewMonth, setViewMonth] = useState(() => {
    const [y, m] = todayIST.split('-').map(Number);
    return { year: y, month: m - 1 };
  });

  const activeByDate = useMemo(() => {
    const map = new Map();
    activities.forEach((a) => {
      if (a.status === 'deleted') return;
      map.set(a.dateIST, (map.get(a.dateIST) || 0) + 1);
    });
    return map;
  }, [activities]);

  const monthCells = useMemo(
    () => buildMonthGrid(viewMonth.year, viewMonth.month),
    [viewMonth]
  );

  const dayEntries = useMemo(() => {
    return activities
      .filter((a) => a.dateIST === selectedDate)
      .filter((a) => {
        if (!showHistory && a.status === 'deleted') return false;
        if (filter === 'food') return a.type === 'food';
        if (filter === 'water') return a.type === 'water';
        return true;
      })
      .sort((a, b) => String(b.occurredAt || '').localeCompare(String(a.occurredAt || '')));
  }, [activities, selectedDate, filter, showHistory]);

  const daySummary = useMemo(
    () => computeDailySummary(selectedDate, activities),
    [selectedDate, activities]
  );

  const dayAuditLogs = useMemo(() => {
    const ids = new Set(activities.filter((a) => a.dateIST === selectedDate).map((a) => a.activityId));
    return auditLogs.filter((l) => ids.has(l.activityId));
  }, [auditLogs, activities, selectedDate]);

  const changeMonth = (delta) => {
    setViewMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-care-text">My Diary</h1>
          <p className="text-xs text-care-muted">Every meal &amp; sip saved gently in one place.</p>
        </div>
        <CharacterSlot pose="bubu-idle" size={44} showLabel={false} />
      </div>

      {/* Calendar Card */}
      <section className="care-card p-4">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
            className="p-2 rounded-full bg-care-bg hover:bg-care-soft text-care-text"
          >
            <ChevronLeft size={18} />
          </button>
          <p className="font-display font-bold text-sm text-care-text">
            {formatMonthYear(viewMonth.year, viewMonth.month)}
          </p>
          <button
            type="button"
            onClick={() => changeMonth(1)}
            aria-label="Next month"
            className="p-2 rounded-full bg-care-bg hover:bg-care-soft text-care-text"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="grid grid-cols-7 text-center text-[10px] font-bold text-care-muted mb-1">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {monthCells.map((cell, idx) => {
            if (!cell) return <span key={`empty-${idx}`} />;
            const isSelected = cell === selectedDate;
            const isToday = cell === todayIST;
            const hasLogs = activeByDate.has(cell);
            return (
              <button
                key={cell}
                type="button"
                onClick={() => setSelectedDate(cell)}
                className={`relative h-9 rounded-xl text-xs font-bold flex flex-col items-center justify-center transition-all ${
                  isSelected
                    ? 'bg-care-button text-white shadow-sm'
                    : isToday
                      ? 'bg-care-soft text-care-text'
                      : 'hover:bg-care-bg text-care-text'
                }`}
              >
                <span>{Number(cell.slice(8, 10))}</span>
                {hasLogs && (
                  <span
                    className={`w-1 h-1 rounded-full mt-0.5 ${
                      isSelected ? 'bg-white' : 'bg-care-button'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Day Summary */}
      <section className="care-card p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-display font-bold text-base text-care-text">
              {formatDisplayDate(selectedDate)}
            </h2>
            <p className="text-[11px] text-care-muted">
              {selectedDate === todayIST ? 'Today' : 'Journal snapshot'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              showHistory
                ? 'bg-[#FFF4E0] text-[#9F6A1A] border-[#F3D8A8]'
                : 'bg-care-bg text-care-muted border-transparent'
            }`}
          >
            <History size={12} /> History
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="rounded-2xl bg-[#FFF4F8] p-3 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-care-button">
              <Utensils size={18} />
            </div>
            <div>
              <p className="font-display text-lg font-bold text-care-text leading-tight">
                {daySummary.foodCount}
              </p>
              <p className="text-[10px] font-bold text-care-muted">Food check-ins</p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#EEF7FF] p-3 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-[#56ADE2]">
              <Droplets size={18} />
            </div>
            <div>
              <p className="font-display text-lg font-bold text-[#2F7DAE] leading-tight">
                {daySummary.waterTotalMl} ml
              </p>
              <p className="text-[10px] font-bold text-care-muted">
                {daySummary.waterCount} {daySummary.waterCount === 1 ? 'entry' : 'entries'}
              </p>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-3">
          {[
            { id: 'all', label: 'All' },
            { id: 'food', label: 'Food only' },
            { id: 'water', label: 'Water only' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                filter === tab.id
                  ? 'bg-care-button text-white'
                  : 'bg-care-bg text-care-muted hover:text-care-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Timeline */}
        {dayEntries.length === 0 ? (
          <div className="text-center py-8 px-4 rounded-2xl bg-care-bg/60">
            <CharacterSlot pose="bubu-sleepy" size={50} showLabel={false} className="mb-2" />
            <p className="font-display font-bold text-sm text-care-text">No entries on this day</p>
            <p className="text-xs text-care-muted mt-0.5">
              Pick another date above or log from Home!
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {dayEntries.map((act) => (
              <ActivityTimelineItem
                key={act.activityId}
                activity={act}
                mealSchedule={preferences.mealSchedule}
                canEdit
                onEdit={setEditingActivity}
              />
            ))}
          </div>
        )}

        {/* Correction audit log drawer */}
        {showHistory && dayAuditLogs.length > 0 && (
          <div className="mt-4 pt-3 border-t border-care-soft">
            <p className="text-[11px] font-bold text-care-muted uppercase tracking-wide mb-2">
              Correction &amp; Edit Trail
            </p>
            <div className="space-y-1.5">
              {dayAuditLogs.map((log) => (
                <div
                  key={log.logId}
                  className="text-[11px] text-care-text bg-care-bg rounded-xl px-3 py-2 flex items-center justify-between gap-2"
                >
                  <span>
                    <strong className="capitalize">{log.action}</strong>
                    {log.note ? ` · ${log.note}` : ''}
                  </span>
                  <span className="text-care-muted shrink-0">{formatTimeIST(log.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <EditActivitySheet
        activity={editingActivity}
        isOpen={Boolean(editingActivity)}
        onClose={() => setEditingActivity(null)}
        mealSchedule={preferences.mealSchedule}
        onSave={editActivity}
        onDelete={deleteActivity}
      />
    </div>
  );
}
