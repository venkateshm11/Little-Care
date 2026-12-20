import { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Sparkles, Droplets, Moon, Utensils } from 'lucide-react';
import { AUTHORIZED_ASSETS_ENABLED, CHARACTER_ASSETS } from '../../constants/characterAssets';

const SYMBOL_ICONS = {
  bubu: Heart,
  dudu: Heart,
  couple: Moon,
};

const POSE_ICON = {
  'bubu-eating': Utensils,
  'bubu-drinking': Droplets,
  'bubu-happy': Sparkles,
  'bubu-sleepy': Moon,
  'dudu-sleepy': Moon,
  'couple-goodnight': Moon,
};

/**
 * Renders either the authorized Bubu/Dudu transparent PNG/WebP artwork
 * (when AUTHORIZED_ASSETS_ENABLED is true and the file exists), or a clearly
 * identified pastel placeholder token — never generic bear/panda drawings
 * misrepresented as the original characters.
 */
export function CharacterSlot({
  pose = 'bubu-idle',
  size = 64,
  showLabel = true,
  animate = true,
  className = '',
}) {
  const asset = CHARACTER_ASSETS[pose] || CHARACTER_ASSETS['bubu-idle'];
  const [imgFailed, setImgFailed] = useState(false);

  const isBubu = asset.character === 'bubu';
  const isDudu = asset.character === 'dudu';
  const IconComp = POSE_ICON[pose] || SYMBOL_ICONS[asset.character] || Heart;

  const shouldShowImg = AUTHORIZED_ASSETS_ENABLED && !imgFailed;

  const bgClasses = isBubu
    ? 'bg-white border-2 border-[#F4A6C1]/60 text-[#EC83A9] shadow-soft'
    : isDudu
      ? 'bg-[#F5EBE4] border-2 border-[#A67C63]/45 text-[#8E654D] shadow-card'
      : 'bg-gradient-to-br from-white via-[#FFEAF1] to-[#F3EAE4] border-2 border-[#F4A6C1]/50 text-[#EC83A9] shadow-soft';

  const floatAnim = animate
    ? {
        y: [0, -4, 0],
        transition: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
      }
    : undefined;

  return (
    <motion.div
      animate={floatAnim}
      className={`inline-flex flex-col items-center justify-center shrink-0 ${className}`}
    >
      {shouldShowImg ? (
        <img
          src={asset.src}
          alt={asset.alt}
          width={size}
          height={size}
          onError={() => setImgFailed(true)}
          style={{ width: size, height: size }}
          className="object-contain select-none pointer-events-none"
        />
      ) : (
        <div
          role="img"
          aria-label={`${asset.placeholderTitle} (${asset.placeholderTag})`}
          style={{ width: size, height: size }}
          className={`relative rounded-full flex flex-col items-center justify-center select-none ${bgClasses}`}
        >
          <IconComp
            size={Math.max(16, Math.round(size * 0.34))}
            strokeWidth={2.2}
            fill={IconComp === Heart ? 'currentColor' : 'none'}
            className="opacity-90"
          />
          {size >= 52 && (
            <span
              className="font-display font-bold leading-none mt-0.5 tracking-tight"
              style={{ fontSize: Math.max(9, Math.round(size * 0.17)) }}
            >
              {isBubu ? 'Bubu' : isDudu ? 'Dudu' : 'B & D'}
            </span>
          )}
          <span
            aria-hidden="true"
            className={`absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-white flex items-center justify-center ${
              isBubu ? 'bg-[#FFFFFF]' : isDudu ? 'bg-[#A67C63]' : 'bg-[#F4A6C1]'
            }`}
            style={{ width: Math.max(12, Math.round(size * 0.22)), height: Math.max(12, Math.round(size * 0.22)) }}
          >
            {isBubu && <span className="block w-1.5 h-1.5 rounded-full bg-[#F4A6C1]" />}
            {isDudu && <span className="block w-1.5 h-1.5 rounded-full bg-[#F3EAE4]" />}
          </span>
        </div>
      )}
      {!shouldShowImg && showLabel && (
        <span className="mt-1 text-[9px] font-semibold tracking-wide uppercase text-care-muted/80 bg-white/75 px-1.5 py-0.5 rounded-full border border-care-primary/20 whitespace-nowrap">
          {asset.character === 'bubu' ? 'Bubu · placeholder' : asset.character === 'dudu' ? 'Dudu · placeholder' : 'Couple · placeholder'}
        </span>
      )}
    </motion.div>
  );
}
