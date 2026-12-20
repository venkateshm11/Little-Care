import { useEffect, useState } from 'react';
import { Check, Loader2, Trash2 } from 'lucide-react';
import { BottomSheet } from '../layout/BottomSheet';
import { getTimeInputIST, istDateTimeToISO } from '../../utils/dateIST';

export function EditActivitySheet({
  activity,
  isOpen,
  onClose,
  mealSchedule = [],
  onSave,
  onDelete,
}) {
  const [mealType, setMealType] = useState('breakfast');
  const [customMealLabel, setCustomMealLabel] = useState('');
  const [quantityMl, setQuantityMl] = useState(250);
  const [description, setDescription] = useState('');
  const [dateIST, setDateIST] = useState('');
  const [timeHHMM, setTimeHHMM] = useState('12:00');
  const [correctionNote, setCorrectionNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (activity && isOpen) {
      setMealType(activity.mealType || 'other');
      setCustomMealLabel(activity.customMealLabel || '');
      setQuantityMl(activity.quantityMl || 250);
      setDescription(activity.description || '');
      setDateIST(activity.dateIST || '');
      setTimeHHMM(getTimeInputIST(activity.occurredAt));
      setCorrectionNote('');
      setConfirmDelete(false);
      setSubmitting(false);
      setError('');
    }
  }, [activity, isOpen]);

  if (!activity) return null;
  const isFood = activity.type === 'food';

  const handleSave = async () => {
    if (submitting) return;
    if (!isFood) {
      const ml = Math.round(Number(quantityMl));
      if (!Number.isFinite(ml) || ml < 1 || ml > 3000) {
        setError('Please enter a water amount between 1 ml and 3000 ml.');
        return;
      }
    }
    setSubmitting(true);
    setError('');
    try {
      await onSave(
        activity,
        {
          mealType: isFood ? mealType : null,
          customMealLabel: isFood && customMealLabel.trim() ? customMealLabel.trim() : null,
          quantityMl: !isFood ? Math.round(Number(quantityMl)) : null,
          description: description.trim(),
          dateIST,
          occurredAt: istDateTimeToISO(dateIST, timeHHMM),
          isRetrospective: true,
        },
        correctionNote.trim() || 'Corrected by Bubu'
      );
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not update this entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await onDelete(activity, correctionNote.trim() || 'Removed by Bubu');
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not remove this entry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={isFood ? 'Edit Food Entry' : 'Edit Water Entry'}
      subtitle="Changes are recorded in the diary history so totals stay transparent."
    >
      <div className="space-y-4">
        {isFood ? (
          <>
            <div>
              <label className="block text-xs font-bold text-care-text mb-1.5">Meal category</label>
              <div className="flex flex-wrap gap-2">
                {[...mealSchedule.map((m) => ({ id: m.id, label: m.label })), { id: 'other', label: 'Other food' }].map(
                  (opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMealType(opt.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                        mealType === opt.id
                          ? 'bg-care-button text-white border-care-button'
                          : 'bg-white text-care-text border-care-primary/30'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                )}
              </div>
            </div>

            {mealType === 'other' && (
              <div>
                <label htmlFor="edit-custom-meal" className="block text-xs font-bold text-care-text mb-1">
                  Custom meal name
                </label>
                <input
                  id="edit-custom-meal"
                  type="text"
                  maxLength={60}
                  value={customMealLabel}
                  onChange={(e) => setCustomMealLabel(e.target.value)}
                  className="care-input"
                />
              </div>
            )}
          </>
        ) : (
          <div>
            <label htmlFor="edit-water-ml" className="block text-xs font-bold text-care-text mb-1">
              Water quantity (ml)
            </label>
            <input
              id="edit-water-ml"
              type="number"
              inputMode="numeric"
              min={1}
              max={3000}
              value={quantityMl}
              onChange={(e) => setQuantityMl(e.target.value)}
              className="care-input"
            />
          </div>
        )}

        <div>
          <label htmlFor="edit-desc" className="block text-xs font-bold text-care-text mb-1">
            Note / description
          </label>
          <textarea
            id="edit-desc"
            rows={2}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="care-input resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="edit-date" className="block text-xs font-bold text-care-text mb-1">
              Date (IST)
            </label>
            <input
              id="edit-date"
              type="date"
              value={dateIST}
              onChange={(e) => setDateIST(e.target.value)}
              className="care-input text-xs py-2"
            />
          </div>
          <div>
            <label htmlFor="edit-time" className="block text-xs font-bold text-care-text mb-1">
              Time (IST)
            </label>
            <input
              id="edit-time"
              type="time"
              value={timeHHMM}
              onChange={(e) => setTimeHHMM(e.target.value)}
              className="care-input text-xs py-2"
            />
          </div>
        </div>

        <div>
          <label htmlFor="correction-note" className="block text-xs font-bold text-care-text mb-1">
            Reason for correction (optional)
          </label>
          <input
            id="correction-note"
            type="text"
            maxLength={300}
            value={correctionNote}
            onChange={(e) => setCorrectionNote(e.target.value)}
            placeholder="e.g., Fixed quantity or meal time"
            className="care-input text-sm"
          />
        </div>

        {error && (
          <p className="text-xs font-semibold text-[#BD4F73] bg-[#FFE7EE] px-3 py-2 rounded-xl">
            {error}
          </p>
        )}

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={handleSave}
            className="flex-1 py-3 rounded-full bg-care-button text-white font-display font-bold text-sm shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {submitting ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            Save Changes
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="p-3 rounded-full bg-[#FFE7EE] text-[#BD4F73] hover:bg-[#FFD6E2] transition-colors"
              aria-label="Delete entry"
            >
              <Trash2 size={18} />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleDelete}
              className="px-4 py-3 rounded-full bg-[#C84D76] text-white font-bold text-xs"
            >
              Confirm Delete
            </button>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
