/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        display: [
          'Fraunces',
          'Georgia',
          'Cambria',
          'Times New Roman',
          'serif',
        ],
      },
      colors: {
        sidebar: {
          DEFAULT: '#073B35',
          hover: '#174E43',
          activeBg: '#DDF3D7',
          activeText: '#174B38',
          text: '#F1F5F3',
          muted: '#9AB8B1',
          border: '#134D44',
        },
        canvas: '#F7F8F6',
        ink: {
          DEFAULT: '#182329',
          secondary: '#64716D',
          muted: '#85918D',
        },
        line: '#E5E9E6',
        primary: {
          DEFAULT: '#126B43',
          hover: '#0E5837',
          tint: '#DFF2E3',
        },
        forest: {
          50: '#F2F9F4',
          100: '#DFF2E3',
          200: '#C3E6CB',
          600: '#176B3C',
          700: '#126B43',
          800: '#174B38',
          900: '#126B43',
          950: '#073B35',
        },
        navy: {
          700: '#495653',
          800: '#27343A',
          900: '#182329',
          950: '#0E171B',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(24, 35, 41, 0.04)',
        elevated: '0 6px 20px rgba(24, 35, 41, 0.08)',
      },
    },
  },
  plugins: [],
};
