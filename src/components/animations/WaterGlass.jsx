import { motion } from 'framer-motion';

/**
 * Animated filling water glass with gentle surface wave & rising bubbles.
 */
export function WaterGlass({ currentMl = 0, goalMl = 2000, size = 96 }) {
  const safeGoal = Math.max(250, Number(goalMl) || 2000);
  const pct = Math.min(100, Math.max(0, Math.round((currentMl / safeGoal) * 100)));
  const fillHeight = Math.max(pct === 0 ? 0 : 12, pct);

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: Math.round(size * 1.12) }}
      aria-label={`Water glass ${pct}% of daily preference`}
    >
      <div
        className="relative w-full h-full rounded-b-[1.8rem] rounded-t-xl border-[3px] border-[#69B8E8]/55 bg-[#F2F9FF] overflow-hidden shadow-inner"
      >
        {/* Rising water level */}
        <motion.div
          initial={{ height: 0 }}
          animate={{ height: `${fillHeight}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#58AEE2] via-[#7BC4EE] to-[#A6DCFA]"
        >
          {/* Subtle animated wave crest */}
          <div className="absolute -top-2.5 left-0 w-[200%] h-5 overflow-hidden animate-wave">
            <svg viewBox="0 0 240 20" className="w-full h-full fill-[#A6DCFA]">
              <path d="M0 10 Q30 0 60 10 T120 10 T180 10 T240 10 V20 H0 Z" />
            </svg>
          </div>

          {/* Cute bubbles */}
          {pct > 5 && (
            <>
              <motion.span
                animate={{ y: [-2, -26], opacity: [0.7, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
                className="absolute bottom-2 left-1/4 w-2 h-2 rounded-full bg-white/70"
              />
              <motion.span
                animate={{ y: [-2, -32], opacity: [0.65, 0] }}
                transition={{ duration: 3.0, repeat: Infinity, delay: 0.7, ease: 'easeOut' }}
                className="absolute bottom-3 right-1/4 w-1.5 h-1.5 rounded-full bg-white/75"
              />
              <motion.span
                animate={{ y: [-2, -20], opacity: [0.6, 0] }}
                transition={{ duration: 2.1, repeat: Infinity, delay: 1.2, ease: 'easeOut' }}
                className="absolute bottom-1 left-1/2 w-1.5 h-1.5 rounded-full bg-white/60"
              />
            </>
          )}
        </motion.div>

        {/* Glass shine */}
        <div className="pointer-events-none absolute top-3 left-2 bottom-4 w-2 rounded-full bg-white/50" />

        {/* Percentage label */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className={`font-display font-bold text-sm drop-shadow-sm ${
              fillHeight > 52 ? 'text-white' : 'text-[#3F89B8]'
            }`}
          >
            {pct}%
          </span>
        </div>
      </div>
    </div>
  );
}
