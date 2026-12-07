/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Noto Sans Tamil', 'system-ui', 'sans-serif'],
      },
      colors: {
        canvas: {
          dark: '#0B1120',
          light: '#F8FAFC',
        },
        surface: {
          dark: '#111827',
          elevated: '#1E293B',
        },
        brand: {
          teal: '#14B8A6',
          medium: '#0F766E',
          deep: '#134E4A',
        },
      },
    },
  },
  plugins: [],
};
