/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f3f7f4',
          100: '#e2ece5',
          200: '#c5d9cb',
          600: '#1f6f43',
          700: '#185c37',
          800: '#144c2e',
          900: '#0f3b24',
          950: '#092415',
        },
        ivory: '#FAF9F6',
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Tamil', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
