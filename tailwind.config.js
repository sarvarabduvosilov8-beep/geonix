/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#05070d',
        neon: '#66e3ff',
        violet: '#a78bfa'
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'Segoe UI', 'Inter', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        glass: '0 1px 0 0 rgba(255,255,255,0.10) inset, 0 -1px 0 0 rgba(0,0,0,0.35) inset, 0 22px 60px -20px rgba(0,0,0,0.9)',
        glow: '0 0 0 1px rgba(102,227,255,0.35), 0 10px 40px -10px rgba(102,227,255,0.55)'
      },
      backdropBlur: { xs: '2px' }
    }
  },
  plugins: []
};
