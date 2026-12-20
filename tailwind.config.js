/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        care: {
          bg: 'var(--care-bg)',
          primary: 'var(--care-primary)',
          button: 'var(--care-button)',
          soft: 'var(--care-soft)',
          card: 'var(--care-card)',
          text: 'var(--care-text)',
          muted: 'var(--care-muted)',
          water: 'var(--care-water)',
          waterAccent: 'var(--care-water-accent)',
          dudu: 'var(--care-dudu)',
          duduSoft: 'var(--care-dudu-soft)',
        },
      },
      fontFamily: {
        display: ['"Quicksand"', '"Nunito"', 'system-ui', 'sans-serif'],
        body: ['"Nunito"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(236, 131, 169, 0.28)',
        card: '0 8px 24px -12px rgba(104, 75, 88, 0.14)',
        orbPink: '0 14px 30px -6px rgba(236, 131, 169, 0.45), inset 0 2px 6px rgba(255,255,255,0.65)',
        orbBlue: '0 14px 30px -6px rgba(105, 184, 232, 0.42), inset 0 2px 6px rgba(255,255,255,0.7)',
        nav: '0 -6px 24px -8px rgba(104, 75, 88, 0.12)',
      },
      borderRadius: {
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
