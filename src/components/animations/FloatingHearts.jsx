import { AnimatePresence, motion } from 'framer-motion';

const HEART_ITEMS = [
  { id: 1, x: -72, y: -145, scale: 1.0, delay: 0.0, emoji: '💗' },
  { id: 2, x: 64, y: -155, scale: 0.9, delay: 0.08, emoji: '🤍' },
  { id: 3, x: -24, y: -175, scale: 1.2, delay: 0.04, emoji: '❤️' },
  { id: 4, x: 28, y: -130, scale: 0.85, delay: 0.14, emoji: '💕' },
  { id: 5, x: -96, y: -110, scale: 0.8, delay: 0.18, emoji: '✨' },
  { id: 6, x: 96, y: -115, scale: 0.85, delay: 0.12, emoji: '✨' },
];

export function FloatingHearts({ triggerKey, mode = 'food' }) {
  const waterEmojis = ['💧', '🫧', '💙', '✨', '🤍', '💧'];
  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
      <AnimatePresence>
        {triggerKey ? (
          <motion.div key={triggerKey} className="relative">
            {HEART_ITEMS.map((item, idx) => (
              <motion.span
                key={item.id}
                initial={{ opacity: 0, x: 0, y: 20, scale: 0.4 }}
                animate={{
                  opacity: [0, 1, 1, 0],
                  x: item.x,
                  y: item.y,
                  scale: item.scale,
                  rotate: idx % 2 === 0 ? -12 : 12,
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.25, delay: item.delay, ease: 'easeOut' }}
                className="absolute text-2xl select-none"
              >
                {mode === 'water' ? waterEmojis[idx] : item.emoji}
              </motion.span>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
