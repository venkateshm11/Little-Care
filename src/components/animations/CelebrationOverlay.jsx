import { AnimatePresence, motion } from 'framer-motion';
import { CharacterSlot } from '../common/CharacterSlot';
import { SyncBadge } from '../common/SyncBadge';

export function CelebrationOverlay({ celebration, showPlaceholderLabels = true, onClose }) {
  return (
    <AnimatePresence>
      {celebration && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#684B58]/25 backdrop-blur-sm p-5"
          role="dialog"
          aria-live="polite"
          aria-label={celebration.title}
        >
          <motion.div
            initial={{ scale: 0.82, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-[2rem] bg-white p-6 text-center shadow-soft border border-care-primary/30"
          >
            <div className="flex items-center justify-center gap-4 mb-4">
              <CharacterSlot
                pose={celebration.kind === 'water' ? 'bubu-drinking' : 'bubu-eating'}
                size={76}
                showLabel={showPlaceholderLabels}
              />
              <span className="text-xl" aria-hidden="true">
                {celebration.kind === 'water' ? '💧' : '❤️'}
              </span>
              <CharacterSlot
                pose="dudu-cheering"
                size={68}
                showLabel={showPlaceholderLabels}
              />
            </div>

            <h3 className="font-display text-xl font-bold text-care-text">
              {celebration.title}
            </h3>
            <p className="mt-1.5 text-sm text-care-muted leading-relaxed">
              {celebration.subtitle}
            </p>

            {celebration.syncState && (
              <div className="mt-3 flex justify-center">
                <SyncBadge state={celebration.syncState} />
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-full bg-care-button py-2.5 text-sm font-bold text-white shadow-sm active:scale-95 transition-transform"
            >
              Yay!
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
