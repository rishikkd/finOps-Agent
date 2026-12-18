/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: '#FAF9F6',
          100: '#F5F4F0',
          200: '#EEEDE8',
          300: '#E5E3DC',
          400: '#D4D1C7',
        },
        charcoal: {
          900: '#1D1C1A',
          800: '#2A2926',
          700: '#3D3B37',
          600: '#58554F',
          500: '#76736C',
          400: '#9A968E',
        },
        champagne: {
          50: '#F8F5EE',
          100: '#EFE9DA',
          200: '#E2D8C0',
          300: '#CFC1A2',
          400: '#B8A57E',
        },
        olive: {
          50: '#F2F4EE',
          100: '#E3E7DB',
          300: '#9EA88D',
          500: '#6C7A58',
          700: '#4D593D',
        },
        sage: {
          50: '#EFF5F0',
          500: '#4F7A5A',
          600: '#3F6649',
        },
        terracotta: {
          50: '#F9F0EE',
          500: '#B45B49',
          600: '#994837',
        },
      },
      fontFamily: {
        sans: [
          '"DM Sans"',
          '"Plus Jakarta Sans"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(29, 28, 26, 0.04), 0 4px 16px rgba(29, 28, 26, 0.03)',
        card: '0 2px 8px rgba(29, 28, 26, 0.04), 0 12px 28px rgba(29, 28, 26, 0.04)',
        pill: '0 2px 6px rgba(29, 28, 26, 0.08)',
      },
    },
  },
  plugins: [],
};
