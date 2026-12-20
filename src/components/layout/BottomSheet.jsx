import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

/**
 * Accessible mobile-first Bottom Sheet (centered card on tablet/desktop).
 * Supports Escape-key dismissal, backdrop click, and body scroll locking.
 */
export function BottomSheet({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-md' }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#684B58]/30 backdrop-blur-[2px]"
          />

          {/* Panel */}
          <motion.div
            initial={{ y: '100%', opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.4 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className={`relative z-10 w-full ${maxWidth} max-h-[88dvh] flex flex-col rounded-t-[2rem] sm:rounded-[2rem] bg-white shadow-soft border border-care-primary/25 overflow-hidden`}
          >
            {/* Mobile drag handle */}
            <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
              <span className="h-1.5 w-11 rounded-full bg-care-primary/35" />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between px-5 pt-3 pb-3 border-b border-care-soft">
              <div>
                <h2 className="font-display text-lg font-bold text-care-text">{title}</h2>
                {subtitle && <p className="text-xs text-care-muted mt-0.5">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="p-2 -mr-1 rounded-full bg-care-bg text-care-text hover:bg-care-soft transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable content */}
            <div className="overflow-y-auto px-5 py-4 pb-safe">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
