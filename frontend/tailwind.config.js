/** @type {import('tailwindcss').Config} */

// Colors are CSS variables (see src/index.css) so light/dark themes swap in one place.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        surface: v('surface'),
        'surface-2': v('surface-2'),
        line: v('line'),
        ink: v('ink'),
        'ink-2': v('ink-2'),
        'ink-3': v('ink-3'),
        brand: {
          DEFAULT: v('brand'),
          strong: v('brand-strong'),
          soft: v('brand-soft'),
          ink: v('brand-ink'),
        },
        'on-brand': v('on-brand'),
        panel: { DEFAULT: v('panel'), 2: v('panel-2') },
        navy: '#0b2333',
        mint: '#cff0ea',
        warn: { DEFAULT: v('warn'), soft: v('warn-soft') },
        danger: { DEFAULT: v('danger'), soft: v('danger-soft') },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem',
      },
      boxShadow: {
        card: '0 1px 2px rgb(11 35 51 / 0.04), 0 1px 3px rgb(11 35 51 / 0.06)',
        lift: '0 8px 24px -6px rgb(11 35 51 / 0.14)',
        nav: '0 -4px 20px rgb(11 35 51 / 0.06)',
      },
      keyframes: {
        'fade-up': { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        shimmer: { from: { transform: 'translateX(-100%)' }, to: { transform: 'translateX(100%)' } },
        scan: { '0%,100%': { top: '6%' }, '50%': { top: '90%' } },
      },
      animation: {
        'fade-up': 'fade-up .3s ease-out both',
        'fade-in': 'fade-in .2s ease-out both',
        shimmer: 'shimmer 1.4s ease-in-out infinite',
        scan: 'scan 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
