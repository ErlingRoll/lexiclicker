/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#17203a',
        mist: '#f5f7ff',
        violet: '#6d5ce7',
        peach: '#ffb17d',
        mint: '#92e4c1',
      },
      boxShadow: {
        soft: '0 20px 55px rgba(54, 50, 105, 0.12)',
      },
    },
  },
  plugins: [],
};
