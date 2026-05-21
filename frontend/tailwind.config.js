/** @type {import('tailwindcss').Config} */
import forms from '@tailwindcss/forms'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#262624',
          card: '#30302E',
          sidebar: '#1F1E1D',
          elevated: '#35343A',
          subtle: '#2E2D2B',
        },
        border: {
          DEFAULT: '#3F3E3C',
          strong: '#4D4C49',
        },
        accent: {
          DEFAULT: '#D97757',
          hover: '#E9987B',
          dim: '#D9775733',
          soft: '#D9775722',
        },
        status: {
          active: '#6FAE6C',
          warn: '#D18C3C',
          danger: '#D06464',
          pending: '#8A857A',
          info: '#7F9EDA',
        },
        text: {
          DEFAULT: '#F5F4EE',
          muted: '#A8A59A',
          dim: '#77756F',
          inverse: '#262624',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'sans-serif',
        ],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '6px',
        md: '8px',
        lg: '12px',
        xl: '16px',
      },
      boxShadow: {
        none: 'none',
        xs: '0 1px 2px 0 rgba(0, 0, 0, 0.3)',
        sm: '0 1px 3px 0 rgba(0, 0, 0, 0.4), 0 1px 2px -1px rgba(0, 0, 0, 0.3)',
        card: '0 1px 3px 0 rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(63, 62, 60, 0.5)',
        glow: '0 0 0 3px rgba(217, 119, 87, 0.2)',
      },
      keyframes: {
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        dot: {
          '0%, 80%, 100%': { opacity: '0.3' },
          '40%': { opacity: '1' },
        },
      },
      animation: {
        blink: 'blink 1s step-end infinite',
        'fade-in': 'fadeIn 240ms ease-out',
        dot1: 'dot 1.4s ease-in-out 0s infinite',
        dot2: 'dot 1.4s ease-in-out 0.2s infinite',
        dot3: 'dot 1.4s ease-in-out 0.4s infinite',
      },
    },
  },
  plugins: [forms],
}
