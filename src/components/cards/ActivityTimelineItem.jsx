import { useState } from 'react';
import { Clock, Edit3, History, RotateCcw } from 'lucide-react';
import { MealIcon, formatMealLabel, getIconKeyForMeal } from '../common/MealIcon';
import { SyncBadge } from '../common/SyncBadge';
import { formatTimeIST } from '../../utils/dateIST';

export function ActivityTimelineItem({
  activity,
  mealSchedule = [],
  canEdit = false,
  onEdit,
  showDate = false,
}) {
  const [photoExpanded, setPhotoExpanded] = useState(false);
  const isFood = activity.type === 'food';
  const isDeleted = activity.status === 'deleted';
  const isEdited = (Number(activity.editCount) || 0) > 0 && !isDeleted;

  const title = isFood
    ? formatMealLabel(activity, mealSchedule)
    : `Drank ${activity.quantityMl} ml`;

  const imgSrc = activity.photoData || activity.photoUrl || null;

  return (
    <div
      className={`rounded-2xl p-3.5 border transition-colors ${
        isDeleted
          ? 'bg-[#FAF4F6] border-dashed border-care-primary/30 opacity-70'
          : 'bg-white border-care-primary/20 shadow-sm'
      }`}
    >
      <div className="flex items-start gap-3">
        <MealIcon
          iconKey={isFood ? getIconKeyForMeal(activity.mealType) : 'water'}
          size={18}
          boxSize={38}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className={`font-display font-bold text-sm text-care-text ${isDeleted ? 'line-through' : ''}`}>
                {title}
              </p>
              <p className="text-[11px] font-semibold text-care-muted flex items-center gap-1 mt-0.5">
                <Clock size={11} />
                {showDate ? `${activity.dateIST} · ` : ''}
                {formatTimeIST(activity.occurredAt)}
              </p>
            </div>

            {canEdit && !isDeleted && (
              <button
                type="button"
                onClick={() => onEdit?.(activity)}
                aria-label={`Edit ${title}`}
                className="p-2 rounded-full text-care-muted hover:text-care-button hover:bg-care-soft/60 transition-colors"
              >
                <Edit3 size={15} />
              </button>
            )}
          </div>

          {activity.description && (
            <p className="mt-1.5 text-xs text-care-text/90 leading-relaxed break-words">
              {activity.description}
            </p>
          )}

          {imgSrc && (
            <div className="mt-2">
              <img
                src={imgSrc}
                alt={`Meal photo for ${title}`}
                onClick={() => setPhotoExpanded((v) => !v)}
                className={`rounded-2xl object-cover border border-care-primary/25 cursor-pointer transition-all ${
                  photoExpanded ? 'w-full max-h-72' : 'w-24 h-20'
                }`}
              />
            </div>
          )}

          {/* Status & Audit Indicator Pills */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {activity._syncState && activity._syncState !== 'synced' && (
              <SyncBadge state={activity._syncState} compact />
            )}

            {activity.isRetrospective && !isDeleted && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F3EEFF] text-[#6B57A5] border border-[#DDD3FA]">
                <RotateCcw size={10} />
                Logged retroactively
              </span>
            )}

            {isEdited && (
              <span
                title={activity.correctionNote || 'Edited after logging'}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFF4E0] text-[#9F6A1A] border border-[#F3D8A8]"
              >
                <History size={10} />
                Corrected {activity.editCount > 1 ? `(${activity.editCount}×)` : ''}
              </span>
            )}

            {isDeleted && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFE7EE] text-[#BD4F73]">
                Removed{activity.correctionNote ? ` · ${activity.correctionNote}` : ''}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
