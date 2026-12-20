import { motion } from 'framer-motion';
import { triggerHaptic } from '../../utils/haptics';

/**
 * Large circular primary logging button (~122px on mobile) designed for
 * effortless two-tap food & water check-ins.
 */
export function CircularActionButton({
  variant = 'food',
  label,
  subtitle,
  icon,
  onClick,
  disabled = false,
  testId,
}) {
  const isWater = variant === 'water';

  const circleClasses = isWater
    ? 'bg-gradient-to-br from-[#EAF6FF] via-[#DCEFFF] to-[#A6DCFA] text-[#2F7DAE] shadow-orbBlue border-2 border-white'
    : 'bg-gradient-to-br from-[#FFD6E6] via-[#F4A6C1] to-[#EC83A9] text-white shadow-orbPink border-2 border-white';

  return (
    <motion.button
      type="button"
      data-testid={testId}
      disabled={disabled}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
      onClick={() => {
        triggerHaptic(18);
        onClick?.();
      }}
      className={`group flex flex-col items-center justify-center rounded-full select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-care-primary/45 disabled:opacity-60 disabled:pointer-events-none w-[132px] h-[132px] sm:w-[144px] sm:h-[144px] ${circleClasses}`}
      aria-label={`${label} — ${subtitle}`}
    >
      <div className="mb-0.5 flex items-center justify-center">{icon}</div>
      <span className="font-display text-[14px] sm:text-[15px] font-bold leading-tight tracking-tight">
        {label}
      </span>
      <span
        className={`mt-0.5 text-[10px] font-semibold leading-tight ${
          isWater ? 'text-[#3F89B8]/90' : 'text-white/95'
        }`}
      >
        {subtitle}
      </span>
    </motion.button>
  );
}
