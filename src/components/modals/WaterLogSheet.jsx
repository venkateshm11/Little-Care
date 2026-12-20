import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Droplets, Loader2 } from 'lucide-react';
import { BottomSheet } from '../layout/BottomSheet';
import { getDateIST, getTimeInputIST, istDateTimeToISO } from '../../utils/dateIST';

export function WaterLogSheet({
  isOpen,
  onClose,
  defaultGlassSizeMl = 250,
  presetsMl = [100, 150, 200, 250, 300],
  onSubmit,
}) {
  const [customMl, setCustomMl] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [isRetro, setIsRetro] = useState(false);
  const [retroDate, setRetroDate] = useState(getDateIST());
  const [retroTime, setRetroTime] = useState(getTimeInputIST());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setCustomMl('');
      setShowCustom(false);
      setIsRetro(false);
      setRetroDate(getDateIST());
      setRetroTime(getTimeInputIST());
      setSubmitting(false);
      setError('');
    }
  }, [isOpen]);

  const handleLogAmount = async (amount) => {
    const ml = Math.round(Number(amount));
    if (!Number.isFinite(ml) || ml < 1 || ml > 3000) {
      setError('Please enter a water amount between 1 ml and 3000 ml.');
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const occurredAt = isRetro ? istDateTimeToISO(retroDate, retroTime) : new Date().toISOString();
      const dateIST = isRetro ? retroDate : getDateIST();
      await onSubmit({
        quantityMl: ml,
        dateIST,
        occurredAt,
        isRetrospective: isRetro,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not log water right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Water Check-In 💧"
      subtitle="Tap a glass size to log instantly!"
    >
      <div className="space-y-4">
        {/* One-tap Default Glass */}
        <motion.button
          type="button"
          disabled={submitting}
          whileTap={{ scale: 0.96 }}
          onClick={() => handleLogAmount(defaultGlassSizeMl)}
          className="w-full py-4 rounded-3xl bg-gradient-to-r from-[#DCEFFF] via-[#C3E4FD] to-[#9ED3F9] text-[#226E9E] font-display font-bold text-base shadow-card border border-white flex items-center justify-center gap-2.5 disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <Droplets size={22} className="fill-[#69B8E8] text-[#3F89B8]" />
          )}
          Quick Add · 1 Glass ({defaultGlassSizeMl} ml)
        </motion.button>

        {/* Preset Quantities */}
        <div>
          <p className="text-xs font-bold text-care-muted mb-2">Pick an amount</p>
          <div className="grid grid-cols-3 gap-2.5">
            {presetsMl.map((ml) => (
              <motion.button
                key={ml}
                type="button"
                disabled={submitting}
                whileTap={{ scale: 0.94 }}
                onClick={() => handleLogAmount(ml)}
                className={`py-3 rounded-2xl border font-display font-bold text-sm transition-colors ${
                  ml === defaultGlassSizeMl
                    ? 'bg-[#EAF6FF] border-[#69B8E8] text-[#2F7DAE]'
                    : 'bg-white border-[#C8E4F8] text-care-text hover:bg-[#F2F9FF]'
                }`}
              >
                {ml} ml
              </motion.button>
            ))}
            <button
              type="button"
              onClick={() => setShowCustom((v) => !v)}
              className="py-3 rounded-2xl border border-dashed border-[#69B8E8] bg-[#F7FBFF] text-[#3F89B8] font-bold text-xs"
            >
              Custom
            </button>
          </div>
        </div>

        {/* Custom ml input */}
        {showCustom && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={3000}
              value={customMl}
              onChange={(e) => setCustomMl(e.target.value)}
              placeholder="Amount in ml (e.g. 350)"
              className="care-input"
              aria-label="Custom water quantity in milliliters"
            />
            <button
              type="button"
              disabled={submitting || !customMl}
              onClick={() => handleLogAmount(customMl)}
              className="px-5 py-3 rounded-full bg-[#69B8E8] text-white font-bold text-sm shrink-0 disabled:opacity-60"
            >
              Add
            </button>
          </div>
        )}

        {/* Retrospective toggle */}
        <div className="rounded-2xl border border-[#C8E4F8] p-3 bg-[#F5FAFF]">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="flex items-center gap-2 text-xs font-bold text-[#356D91]">
              <Clock size={14} />
              Log for an earlier time
            </span>
            <input
              type="checkbox"
              checked={isRetro}
              onChange={(e) => setIsRetro(e.target.checked)}
              className="w-4 h-4 accent-[#69B8E8] rounded"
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
                aria-label="Earlier water date"
              />
              <input
                type="time"
                value={retroTime}
                onChange={(e) => setRetroTime(e.target.value)}
                className="care-input text-xs py-2"
                aria-label="Earlier water time"
              />
            </div>
          )}
        </div>

        {error && (
          <p className="text-xs font-semibold text-[#BD4F73] bg-[#FFE7EE] px-3 py-2 rounded-xl">
            {error}
          </p>
        )}
      </div>
    </BottomSheet>
  );
}
