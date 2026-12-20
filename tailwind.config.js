/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        brand: {
          50: '#ECFDF7',
          100: '#D1FAEB',
          200: '#A4F4DA',
          300: '#6AE8C3',
          400: '#2ED3A8',
          500: '#10B58E',
          600: '#0D7C66',
          700: '#0B6353',
          800: '#0B4F43',
          900: '#093E35',
        },
        surface: {
          canvas: '#F6F7F4',
          card: '#FFFFFF',
          muted: '#EFF1EC',
          border: '#E2E6DD',
        },
        ink: {
          primary: '#14201B',
          secondary: '#4A5A53',
          muted: '#6D7E76',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(20, 32, 27, 0.04), 0 4px 16px -4px rgba(20, 32, 27, 0.06)',
        hover: '0 4px 12px rgba(20, 32, 27, 0.08), 0 12px 28px -8px rgba(13, 124, 102, 0.12)',
      },
    },
  },
  plugins: [],
};
