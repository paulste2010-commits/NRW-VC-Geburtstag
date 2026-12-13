import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        nrw: {
          bg: {
            primary: '#1a1a2e',
            secondary: '#16213e',
            card: '#0f3460',
            cardHover: '#1a4a7a',
          },
          accent: {
            DEFAULT: '#ff0000',
            hover: '#cc0000',
            light: '#ff3333',
          },
          text: {
            primary: '#eaeaea',
            secondary: '#a0a0a0',
            muted: '#6b6b8a',
          },
          border: {
            DEFAULT: '#2a2a4a',
            light: '#3a3a5a',
          },
          group: {
            owner: '#ffd700',
            leitung: '#ff6b35',
            management: '#00d4aa',
            team: '#7c4dff',
            admin: '#ff4757',
            mod: '#ffa502',
            support: '#2ed573',
          },
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      boxShadow: {
        'glow': '0 0 20px rgba(255, 0, 0, 0.15)',
        'glow-lg': '0 0 40px rgba(255, 0, 0, 0.2)',
        'card': '0 4px 20px rgba(0, 0, 0, 0.3)',
      },
    },
  },
  plugins: [],
}
export default config