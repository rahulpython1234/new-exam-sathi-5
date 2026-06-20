import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0A0A0F',
        surface: {
          DEFAULT: '#111118',
          elevated: '#1A1A24',
          high: '#22222F',
        },
        flame: {
          amber: '#FFB800',
          orange: '#FF6B35',
          red: '#FF3366',
          violet: '#8B5CF6',
        },
        rank: {
          novice: '#94A3B8',
          adept: '#10B981',
          warrior: '#F59E0B',
          master: '#8B5CF6',
        },
        success: '#10B981',
        warning: '#F59E0B',
        error: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'flame-sm': '0 0 12px rgba(255, 107, 53, 0.3)',
        'flame-md': '0 0 28px rgba(255, 107, 53, 0.45)',
        'flame-lg': '0 0 52px rgba(255, 107, 53, 0.55)',
        'glow-amber': '0 0 20px rgba(255, 184, 0, 0.4)',
        'glow-violet': '0 0 20px rgba(139, 92, 246, 0.45)',
        'card': '0 4px 24px rgba(0, 0, 0, 0.4)',
        'card-lg': '0 8px 40px rgba(0, 0, 0, 0.6)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      backgroundImage: {
        'gradient-flame': 'linear-gradient(135deg, #FFB800 0%, #FF6B35 50%, #8B5CF6 100%)',
        'gradient-flame-h': 'linear-gradient(90deg, #FF6B35, #FFB800)',
        'gradient-surface': 'linear-gradient(135deg, #1A1A24 0%, #111118 100%)',
        'gradient-node-done': 'linear-gradient(135deg, #FF6B35, #FFB800)',
        'gradient-node-locked': 'linear-gradient(135deg, #22222F, #1A1A24)',
        'gradient-rank-warrior': 'linear-gradient(135deg, #F59E0B, #FF6B35)',
        'gradient-rank-master': 'linear-gradient(135deg, #8B5CF6, #EC4899)',
      },
      keyframes: {
        'pulse-flame': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.85', transform: 'scale(0.96)' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'count-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'pulse-flame': 'pulse-flame 2.5s ease-in-out infinite',
        'float': 'float 3s ease-in-out infinite',
        'count-up': 'count-up 0.5s ease-out forwards',
        'shimmer': 'shimmer 2s linear infinite',
      },
    },
  },
  plugins: [],
}

export default config
