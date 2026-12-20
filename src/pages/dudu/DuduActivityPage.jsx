import { useMemo, useState } from 'react';
import { Radio } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { ActivityTimelineItem } from '../../components/cards/ActivityTimelineItem';
import { CharacterSlot } from '../../components/common/CharacterSlot';

export function DuduActivityPage() {
  const { activities, preferences, isOnline, syncMeta } = useData();
  const [filter, setFilter] = useState('all'); // 'all' | 'food' | 'water' | 'corrected'

  const filtered = useMemo(() => {
    return activities.filter((a) => {
      if (filter === 'food') return a.type === 'food' && a.status !== 'deleted';
      if (filter === 'water') return a.type === 'water' && a.status !== 'deleted';
      if (filter === 'corrected') return (Number(a.editCount) || 0) > 0 || a.status === 'deleted';
      return a.status !== 'deleted';
    });
  }, [activities, filter]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-care-text">Live Activity</h1>
          <p className="text-xs text-care-muted flex items-center gap-1.5 mt-0.5">
            <Radio size={12} className={isOnline && !syncMeta.error ? 'text-[#3B8B59]' : 'text-care-muted'} />
            Read-only real-time feed from Bubu
          </p>
        </div>
        <CharacterSlot pose="dudu-cheering" size={44} showLabel={false} />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: 'All' },
          { id: 'food', label: 'Food' },
          { id: 'water', label: 'Water' },
          { id: 'corrected', label: 'Corrected / Removed' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
              filter === tab.id ? 'bg-[#A67C63] text-white' : 'bg-white text-care-muted border border-care-primary/20'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <section className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="care-card p-8 text-center">
            <p className="font-display font-bold text-sm text-care-text">No matching activities</p>
            <p className="text-xs text-care-muted mt-1">
              New entries from Bubu appear here automatically.
            </p>
          </div>
        ) : (
          filtered.slice(0, 60).map((act) => (
            <ActivityTimelineItem
              key={act.activityId}
              activity={act}
              mealSchedule={preferences.mealSchedule}
              canEdit={false}
              showDate
            />
          ))
        )}
      </section>
    </div>
  );
}
