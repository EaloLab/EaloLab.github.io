/** @type {import('tailwindcss').Config} */
module.exports = {
  // El HTML y los scripts generan clases dinámicamente como strings.
  content: ['./index.html', './assets/js/cv-generator.js'],
  theme: {
    extend: {
      fontFamily: { sans: ['Outfit', 'sans-serif'] },
      colors: {
        dark: '#121212',
        brand: '#ff5e00',
        brandLight: '#ff8c00'
      }
    }
  },
  plugins: []
};
