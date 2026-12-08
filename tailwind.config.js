/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        slateCanvas: {
          top: '#0D1B2A',
          mid: '#162A3A',
          bottom: '#0F202E',
          nav: '#0C1926',
        },
        frost: {
          light: '#E2E8F0',
          platinum: '#DCE4EC',
          mid: '#CBD5E1',
          ink: '#0F1E2E',
          muted: '#475569',
        },
        arctic: {
          sky: '#7DD3FC',
          tooltip: '#162B3C',
          gold: '#EAB308',
          lavender: '#E9D5FF',
          textSecondary: '#94AFC4',
          navInactive: '#7C96AB',
        },
      },
      boxShadow: {
        soft: '0 10px 28px -6px rgba(5, 12, 20, 0.45)',
        'soft-light': '0 10px 28px -10px rgba(15, 30, 46, 0.10)',
      },
    },
  },
  plugins: [],
};
