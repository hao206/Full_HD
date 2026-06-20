/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // ─── CampusForge Design System ────────────────────────
        background: {
          DEFAULT: 'hsl(222, 20%, 7%)',     // #0f1117 — màu nền chính
          secondary: 'hsl(222, 18%, 11%)',   // #171c27
          tertiary: 'hsl(222, 16%, 15%)',    // #1e2535
        },
        surface: {
          DEFAULT: 'hsl(222, 15%, 13%)',
          hover: 'hsl(222, 15%, 17%)',
          active: 'hsl(222, 15%, 20%)',
        },
        border: {
          DEFAULT: 'hsl(222, 15%, 22%)',
          subtle: 'hsl(222, 15%, 18%)',
        },
        // ─── Brand colors ─────────────────────────────────────
        primary: {
          DEFAULT: 'hsl(251, 86%, 65%)',     // Indigo #6d5eff
          hover: 'hsl(251, 86%, 70%)',
          muted: 'hsl(251, 86%, 65%, 0.15)',
          foreground: '#ffffff',
        },
        accent: {
          DEFAULT: 'hsl(280, 70%, 60%)',     // Violet
          muted: 'hsl(280, 70%, 60%, 0.15)',
        },
        // ─── Semantic ─────────────────────────────────────────
        success: 'hsl(142, 71%, 45%)',
        warning: 'hsl(38, 92%, 50%)',
        danger: 'hsl(0, 84%, 60%)',
        // ─── Text ─────────────────────────────────────────────
        text: {
          primary: 'hsl(210, 40%, 95%)',
          secondary: 'hsl(215, 20%, 65%)',
          muted: 'hsl(215, 16%, 47%)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1rem' }],
        sm: ['0.875rem', { lineHeight: '1.25rem' }],
        base: ['1rem', { lineHeight: '1.5rem' }],
        lg: ['1.125rem', { lineHeight: '1.75rem' }],
        xl: ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
      },
      borderRadius: {
        sm: '0.375rem',
        DEFAULT: '0.5rem',
        md: '0.5rem',
        lg: '0.75rem',
        xl: '1rem',
        full: '9999px',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          from: { opacity: '0', transform: 'translateX(12px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
      },
      boxShadow: {
        glow: '0 0 20px hsl(251, 86%, 65%, 0.25)',
        card: '0 1px 3px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.24)',
        modal: '0 25px 50px rgba(0,0,0,0.6)',
      },
    },
  },
  plugins: [],
}
