/**
 * Character Asset Manifest — Copyright-Safe Placeholder System
 *
 * IMPORTANT:
 * Do NOT drop unlicensed or generic bear/panda art here and represent it as
 * the original Bubu & Dudu characters.
 *
 * Once properly licensed / authorized Bubu & Dudu transparent PNG/WebP assets
 * are obtained, place them in `public/characters/` using the exact paths below
 * and flip `useAuthorizedAsset: true` (or let the slot detect them automatically).
 */

export const CHARACTER_ASSETS = {
  // Bubu (WHITE character — girlfriend, owner/logger)
  'bubu-idle': {
    character: 'bubu',
    colorRole: 'white',
    src: '/characters/bubu-idle.png',
    alt: 'Bubu waving gently',
    placeholderTitle: 'Bubu',
    placeholderTag: 'White character · placeholder',
    fallbackSymbol: '🤍',
  },
  'bubu-eating': {
    character: 'bubu',
    colorRole: 'white',
    src: '/characters/bubu-eating.png',
    alt: 'Bubu happily enjoying food',
    placeholderTitle: 'Bubu',
    placeholderTag: 'Eating pose · placeholder',
    fallbackSymbol: '🍓',
  },
  'bubu-drinking': {
    character: 'bubu',
    colorRole: 'white',
    src: '/characters/bubu-drinking.png',
    alt: 'Bubu drinking water',
    placeholderTitle: 'Bubu',
    placeholderTag: 'Water pose · placeholder',
    fallbackSymbol: '💧',
  },
  'bubu-happy': {
    character: 'bubu',
    colorRole: 'white',
    src: '/characters/bubu-happy.png',
    alt: 'Bubu celebrating',
    placeholderTitle: 'Bubu',
    placeholderTag: 'Happy pose · placeholder',
    fallbackSymbol: '✨',
  },
  'bubu-sleepy': {
    character: 'bubu',
    colorRole: 'white',
    src: '/characters/bubu-sleepy.png',
    alt: 'Bubu getting ready for sleep',
    placeholderTitle: 'Bubu',
    placeholderTag: 'Sleepy pose · placeholder',
    fallbackSymbol: '🌙',
  },

  // Dudu (BROWN character — boyfriend, viewer/supporter)
  'dudu-idle': {
    character: 'dudu',
    colorRole: 'brown',
    src: '/characters/dudu-love.png',
    alt: 'Dudu smiling softly',
    placeholderTitle: 'Dudu',
    placeholderTag: 'Brown character · placeholder',
    fallbackSymbol: '🤎',
  },
  'dudu-cheering': {
    character: 'dudu',
    colorRole: 'brown',
    src: '/characters/dudu-cheering.png',
    alt: 'Dudu cheering for Bubu',
    placeholderTitle: 'Dudu',
    placeholderTag: 'Cheering pose · placeholder',
    fallbackSymbol: '🎉',
  },
  'dudu-love': {
    character: 'dudu',
    colorRole: 'brown',
    src: '/characters/dudu-love.png',
    alt: 'Dudu sending love',
    placeholderTitle: 'Dudu',
    placeholderTag: 'Love pose · placeholder',
    fallbackSymbol: '💌',
  },
  'dudu-sleepy': {
    character: 'dudu',
    colorRole: 'brown',
    src: '/characters/couple-goodnight.png',
    alt: 'Dudu sleeping peacefully',
    placeholderTitle: 'Dudu',
    placeholderTag: 'Sleepy pose · placeholder',
    fallbackSymbol: '🌙',
  },

  // Together
  'couple-goodnight': {
    character: 'couple',
    colorRole: 'both',
    src: '/characters/couple-goodnight.png',
    alt: 'Bubu and Dudu wishing goodnight',
    placeholderTitle: 'Bubu & Dudu',
    placeholderTag: 'Goodnight art · placeholder',
    fallbackSymbol: '🌙',
  },
};

/**
 * Toggle to `true` after placing authorized WebP/PNG artwork in `public/characters/`.
 * Keeping this `false` by default avoids unnecessary 404 requests in production
 * while clearly showing the copyright-safe placeholder tokens.
 */
export const AUTHORIZED_ASSETS_ENABLED = true;
