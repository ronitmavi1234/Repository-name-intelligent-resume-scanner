/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#f0e7ff',
          100: '#d4bbff',
          200: '#b78dff',
          300: '#9a5fff',
          400: '#7d31ff',
          500: '#6d28d9',
          600: '#5b21b6',
          700: '#4c1d95',
          800: '#3b0f7a',
          900: '#2a0a5e',
        },
        surface: {
          50: '#1e1b2e',
          100: '#1a1730',
          200: '#151228',
          300: '#110e20',
          400: '#0d0b18',
          500: '#0a0810',
        },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' },
        },
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(109, 40, 217, 0.5), 0 0 10px rgba(109, 40, 217, 0.3)' },
          '100%': { boxShadow: '0 0 20px rgba(109, 40, 217, 0.8), 0 0 40px rgba(109, 40, 217, 0.4)' },
        },
      },
    },
  },
  plugins: [],
}
