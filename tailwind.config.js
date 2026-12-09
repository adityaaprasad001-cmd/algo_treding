/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: '#0E1116',
          surface: '#12161D',
          selected: '#1A1F28',
          hover: '#161B24',
          border: '#232833',
          borderSubtle: '#1B2029',
          text: '#E6E9EF',
          muted: '#9AA3B2',
          accent: '#4C8DFF',
          profit: '#3DD68C',
          profitFill: '#1F7A52',
          loss: '#FF7A6E',
          lossFill: '#B3433D',
          warning: '#F5A524',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      fontSize: {
        label: ['11px', { lineHeight: '16px', letterSpacing: '0.03em' }],
        labelMd: ['12px', { lineHeight: '16px', letterSpacing: '0.02em' }],
        base: ['14px', { lineHeight: '20px' }],
        title: ['22px', { lineHeight: '28px', fontWeight: '700' }],
      },
      borderRadius: {
        card: '8px',
      },
      spacing: {
        sidebar: '220px',
      },
    },
  },
  plugins: [],
};
