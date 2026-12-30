export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#efefef',
        text: '#141e27',
        primary: '#127dbb',
        secondary: '#69c4af',
        sidebar: '#141e27',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'scale-in': { from: { opacity: '0', transform: 'scale(0.97)' }, to: { opacity: '1', transform: 'none' } },
        'slide-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'none' } },
      },
      // "backwards" leaves no transform behind, which would break fixed children
      animation: {
        'fade-in': 'fade-in 0.2s ease-out backwards',
        'scale-in': 'scale-in 0.2s ease-out backwards',
        'slide-up': 'slide-up 0.25s ease-out backwards',
      },
    },
  },
  plugins: [],
}
