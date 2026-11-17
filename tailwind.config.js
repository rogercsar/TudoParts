/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        tudoparts: {
          bg: '#090a0c',
          surface: '#121417',
          panel: '#171a1f',
          panelHover: '#1f232a',
          line: '#242932',
          gold: {
            DEFAULT: '#d4af37',
            light: '#f3d079',
            dark: '#aa820a',
            glow: 'rgba(212, 175, 55, 0.25)',
            soft: 'rgba(212, 175, 55, 0.12)'
          },
          ink: '#f8fafc',
          muted: '#94a3b8',
          mutedDark: '#64748b'
        }
      },
      fontFamily: {
        sans: ['Manrope', 'sans-serif'],
        display: ['"Bricolage Grotesque"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      },
      boxShadow: {
        'gold-glow': '0 0 25px rgba(212, 175, 55, 0.22)',
        'gold-glow-lg': '0 0 40px rgba(212, 175, 55, 0.35)',
        'dark-card': '0 10px 30px rgba(0, 0, 0, 0.6)'
      }
    },
  },
  plugins: [],
}

