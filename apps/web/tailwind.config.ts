import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        aurora: {
          bg: 'var(--aurora-bg)',
          sidebar: 'var(--aurora-sidebar)',
          surface: 'var(--aurora-surface)',
          'surface-hover': 'var(--aurora-surface-hover)',
          border: 'var(--aurora-border)',
          'border-strong': 'var(--aurora-border-strong)',
          primary: 'var(--aurora-primary)',
          'primary-hover': 'var(--aurora-primary-hover)',
          secondary: 'var(--aurora-secondary)',
          accent: 'var(--aurora-accent)',
          'accent-hover': 'var(--aurora-accent-hover)',
          warning: 'var(--aurora-warning)',
          danger: 'var(--aurora-danger)',
          text: 'var(--aurora-text)',
          'text-secondary': 'var(--aurora-text-secondary)',
          'text-muted': 'var(--aurora-text-muted)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['Victor Mono', 'JetBrains Mono', 'Fira Code', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '0.875rem' }],
      },
      spacing: {
        'sidebar-expanded': '260px',
        'sidebar-collapsed': '56px',
      },
      borderRadius: {
        aurora: '6px',
      },
      transitionDuration: {
        '120': '120ms',
        '180': '180ms',
        '250': '250ms',
      },
      animation: {
        'sidebar-expand': 'sidebar-expand 180ms ease-out',
        'sidebar-collapse': 'sidebar-collapse 180ms ease-out',
        'fade-in': 'fade-in 120ms ease-out',
        'slide-up': 'slide-up 180ms ease-out',
      },
      keyframes: {
        'sidebar-expand': {
          from: { width: '56px' },
          to: { width: '260px' },
        },
        'sidebar-collapse': {
          from: { width: '260px' },
          to: { width: '56px' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
