import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, Check, Clock, Image as ImageIcon, Loader2, Trash2 } from 'lucide-react';
import { BottomSheet } from '../layout/BottomSheet';
import { MealIcon, getIconKeyForMeal } from '../common/MealIcon';
import { EXTRA_MEAL_OPTIONS } from '../../constants/meals';
import { getDateIST, getTimeInputIST, istDateTimeToISO } from '../../utils/dateIST';
import { compressImageToDataUrl } from '../../utils/image';

export function FoodLogSheet({
  isOpen,
  onClose,
  mealSchedule = [],
  initialMealType = null,
  onSubmit,
}) {
  const [step, setStep] = useState('pick'); // 'pick' | 'confirm'
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [customLabel, setCustomLabel] = useState('');
  const [description, setDescription] = useState('');
  const [photoData, setPhotoData] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [isRetro, setIsRetro] = useState(false);
  const [retroDate, setRetroDate] = useState(getDateIST());
  const [retroTime, setRetroTime] = useState(getTimeInputIST());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDescription('');
      setCustomLabel('');
      setPhotoData(null);
      setPhotoError('');
      setError('');
      setIsRetro(false);
      setRetroDate(getDateIST());
      setRetroTime(getTimeInputIST());
      setSubmitting(false);

      if (initialMealType) {
        const fromSched = mealSchedule.find((m) => m.id === initialMealType);
        setSelectedMeal(
          fromSched || { id: initialMealType, label: 'Other food', iconKey: getIconKeyForMeal(initialMealType) }
        );
        setStep('confirm');
      } else {
        setSelectedMeal(null);
        setStep('pick');
      }
    }
  }, [isOpen, initialMealType]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectMeal = (meal) => {
    setSelectedMeal(meal);
    setStep('confirm');
    setError('');
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoData(compressed);
    } catch (err) {
      setPhotoError(err?.message || 'Could not process photo.');
    }
  };

  const handleSave = async () => {
    if (submitting || !selectedMeal) return;
    setSubmitting(true);
    setError('');
    try {
      const nowDateIST = getDateIST();
      const occurredAt = isRetro ? istDateTimeToISO(retroDate, retroTime) : new Date().toISOString();
      const dateIST = isRetro ? retroDate : nowDateIST;

      await onSubmit({
        mealType: selectedMeal.id,
        customMealLabel: selectedMeal.id === 'other' && customLabel.trim() ? customLabel.trim() : selectedMeal.isCustom ? selectedMeal.label : null,
        description: description.trim(),
        photoData,
        dateIST,
        occurredAt,
        isRetrospective: isRetro,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save food check-in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const enabledSchedule = mealSchedule.filter((m) => m.enabled !== false);

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={step === 'pick' ? 'What did Bubu eat? 🍓' : `Log ${selectedMeal?.label || 'Food'}`}
      subtitle={step === 'pick' ? 'Tap a meal to check in — no typing needed!' : 'Optional note & photo, then confirm.'}
    >
      {step === 'pick' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {enabledSchedule.map((meal) => (
              <motion.button
                key={meal.id}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => handleSelectMeal(meal)}
                className="flex flex-col items-center justify-center p-4 rounded-3xl bg-care-bg hover:bg-care-soft border border-care-primary/25 transition-colors text-center"
              >
                <MealIcon iconKey={meal.iconKey || getIconKeyForMeal(meal.id)} size={22} boxSize={46} />
                <span className="mt-2 font-display font-bold text-sm text-care-text">
                  {meal.label}
                </span>
                {meal.time && (
                  <span className="text-[11px] text-care-muted mt-0.5">{meal.time}</span>
                )}
              </motion.button>
            ))}
          </div>

          <div>
            <p className="text-xs font-bold text-care-muted mb-2">More options</p>
            <div className="grid grid-cols-2 gap-2.5">
              {EXTRA_MEAL_OPTIONS.map((opt) => (
                <button
                  key={`${opt.id}-${opt.label}`}
                  type="button"
                  onClick={() => handleSelectMeal(opt)}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-care-primary/25 hover:bg-care-bg transition-colors text-left"
                >
                  <MealIcon iconKey={opt.iconKey} size={16} boxSize={32} />
                  <span className="text-xs font-bold text-care-text">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Quick Meal Chip Switcher */}
          <div className="flex items-center justify-between bg-care-bg rounded-2xl p-3 border border-care-primary/20">
            <div className="flex items-center gap-3">
              <MealIcon iconKey={selectedMeal?.iconKey || getIconKeyForMeal(selectedMeal?.id)} size={20} boxSize={40} />
              <div>
                <p className="font-display font-bold text-sm text-care-text">{selectedMeal?.label}</p>
                <p className="text-[11px] text-care-muted">
                  {isRetro ? `${retroDate} · ${retroTime}` : 'Recording current IST time'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep('pick')}
              className="text-xs font-bold text-care-button px-2.5 py-1 rounded-full bg-white hover:bg-care-soft"
            >
              Change
            </button>
          </div>

          {selectedMeal?.id === 'other' && (
            <div>
              <label htmlFor="custom-meal-label" className="block text-xs font-bold text-care-text mb-1">
                Custom meal name (optional)
              </label>
              <input
                id="custom-meal-label"
                type="text"
                maxLength={60}
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="e.g., Idli, Maggi, Smoothie..."
                className="care-input"
              />
            </div>
          )}

          <div>
            <label htmlFor="food-description" className="block text-xs font-bold text-care-text mb-1">
              What did you have? (optional)
            </label>
            <textarea
              id="food-description"
              rows={2}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Skip if you're in a hurry — tap Save!"
              className="care-input resize-none"
            />
          </div>

          {/* Optional photo */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-care-text flex items-center gap-1.5">
                <ImageIcon size={14} className="text-care-button" />
                Photo (optional)
              </span>
              {photoData && (
                <button
                  type="button"
                  onClick={() => setPhotoData(null)}
                  className="text-[11px] font-bold text-[#BD4F73] flex items-center gap-1"
                >
                  <Trash2 size={12} /> Remove
                </button>
              )}
            </div>
            {photoData ? (
              <img
                src={photoData}
                alt="Selected meal preview"
                className="w-full h-36 object-cover rounded-2xl border border-care-primary/30"
              />
            ) : (
              <label className="flex items-center justify-center gap-2 p-3 rounded-2xl border-2 border-dashed border-care-primary/40 bg-care-bg/60 hover:bg-care-soft/40 cursor-pointer text-xs font-bold text-care-muted transition-colors">
                <Camera size={16} />
                Add a cute meal photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="sr-only"
                />
              </label>
            )}
            {photoError && <p className="text-[11px] text-[#BD4F73] mt-1">{photoError}</p>}
          </div>

          {/* Retrospective toggle */}
          <div className="rounded-2xl border border-care-primary/20 p-3 bg-care-bg/50">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="flex items-center gap-2 text-xs font-bold text-care-text">
                <Clock size={14} className="text-care-button" />
                Log for an earlier time
              </span>
              <input
                type="checkbox"
                checked={isRetro}
                onChange={(e) => setIsRetro(e.target.checked)}
                className="w-4 h-4 accent-[#EC83A9] rounded"
              />
            </label>
            {isRetro && (
              <div className="grid grid-cols-2 gap-2.5 mt-3">
                <input
                  type="date"
                  max={getDateIST()}
                  value={retroDate}
                  onChange={(e) => setRetroDate(e.target.value)}
                  className="care-input text-xs py-2"
                  aria-label="Earlier meal date"
                />
                <input
                  type="time"
                  value={retroTime}
                  onChange={(e) => setRetroTime(e.target.value)}
                  className="care-input text-xs py-2"
                  aria-label="Earlier meal time"
                />
              </div>
            )}
          </div>

          {error && (
            <p className="text-xs font-semibold text-[#BD4F73] bg-[#FFE7EE] px-3 py-2 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={handleSave}
            className="w-full py-3.5 rounded-full bg-care-button text-white font-display font-bold text-base shadow-soft flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check size={18} strokeWidth={2.8} />
                I Ate! Save Check-In
              </>
            )}
          </button>
        </div>
      )}
    </BottomSheet>
  );
}
