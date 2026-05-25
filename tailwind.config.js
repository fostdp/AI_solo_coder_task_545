/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'soil-dark': '#5D4037',
        'soil-medium': '#8D6E63',
        'soil-light': '#A1887F',
        'plant-green': '#2E7D32',
        'plant-light': '#4CAF50',
        'water-blue': '#1976D2',
        'water-light': '#64B5F6',
      },
      fontFamily: {
        'sans': ['Noto Sans SC', 'system-ui', 'sans-serif'],
        'mono': ['Roboto Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}
