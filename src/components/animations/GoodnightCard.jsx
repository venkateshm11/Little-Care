import { motion } from 'framer-motion';
import { Moon, Star } from 'lucide-react';
import { CharacterSlot } from '../common/CharacterSlot';

export function GoodnightCard({ showPlaceholderLabels = true }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#F7E8F3] via-[#EDE6FA] to-[#E6EEFA] p-5 border border-[#D8C9EE]/60 shadow-card"
    >
      <motion.div
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2.8, repeat: Infinity }}
        className="absolute top-3 right-5 text-[#9C84C9]"
      >
        <Moon size={22} />
      </motion.div>
      <motion.div
        animate={{ scale: [0.9, 1.15, 0.9] }}
        transition={{ duration: 2.2, repeat: Infinity }}
        className="absolute top-5 right-14 text-[#E6B86C]"
      >
        <Star size={12} fill="currentColor" />
      </motion.div>

      <div className="flex items-center gap-3">
        <CharacterSlot pose="couple-goodnight" size={88} showLabel={false} />
        <div>
          <p className="font-display font-bold text-base text-[#5E4A73]">
            Sweet dreams, Bubu &amp; Dudu
          </p>
          <p className="text-xs text-[#7D6892] mt-0.5">
            Thank you for taking care of yourself today. Rest well!
          </p>
        </div>
      </div>
    </motion.div>
  );
}
