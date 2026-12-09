/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'genesis-primary': '#6366F1',
        'genesis-primary-hover': '#4F46E5',
        'genesis-background': '#FAFAFA',
        'genesis-surface': '#FFFFFF',
        'genesis-text-primary': '#0A0A0A',
        'genesis-text-secondary': '#6B6B6B',
        'genesis-border': '#E8E8EC',
      }
    },
  },
  plugins: [require('@tailwindcss/forms')],
};
