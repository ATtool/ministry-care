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
        canvas: {
          dark: '#080B11',
          deep: '#0D0E13',
          light: '#F4F7FB',
        },
        surface: {
          dark: '#111317',
          elevated: '#181C24',
        },
        brand: {
          teal: '#14B8A6',
          cyan: '#06B6D4',
          mint: '#2DD4BF',
          gold: '#FCD34D',
          medium: '#0F766E',
          deep: '#134E4A',
        },
        neon: {
          green: '#22C55E',
          greenDeep: '#15803D',
          amber: '#F59E0B',
          amberDeep: '#D97706',
          red: '#EF4444',
          redDeep: '#DC2626',
          blue: '#3B82F6',
          blueDeep: '#2563EB',
          cyan: '#06B6D4',
        },
      },
      boxShadow: {
        'glow-green': '0 0 15px -3px rgba(34, 197, 94, 0.32)',
        'glow-amber': '0 0 15px -3px rgba(245, 158, 11, 0.32)',
        'glow-red': '0 0 15px -3px rgba(239, 68, 68, 0.35)',
        'glow-cyan': '0 0 18px -3px rgba(6, 182, 212, 0.4)',
        'glow-blue': '0 0 15px -3px rgba(59, 130, 246, 0.32)',
        'glow-teal': '0 0 15px -3px rgba(20, 184, 166, 0.45)',
        'glow-gold': '0 0 12px -2px rgba(252, 211, 77, 0.45)',
      },
    },
  },
  plugins: [],
};
