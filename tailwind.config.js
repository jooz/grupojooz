/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    './app/**/*.{js,ts,jsx,tsx}',
    './pages/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#8c25f4',
        secondary: '#00f2ea',
        'background-light': '#f7f5f8',
        'background-dark': '#191022',
        'surface-dark': '#261834',
        'border-dark': '#362249',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Noto Sans"', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.25rem',
        lg: '0.5rem',
        xl: '0.75rem',
        full: '9999px',
      },
      backgroundImage: {
        'neon-glow':
          'conic-gradient(from 180deg at 50% 50%, #2a8af6 0deg, #a853ba 180deg, #e92a67 360deg)',
      },
    },
  },
  safelist: [
    // Ensure common utilities and theme keys are always generated (helps dev/Turbopack scanning)
    {
      pattern: /(bg|text|border|from|via|to|shadow)-(primary|secondary|background-dark|background-light|surface-dark|border-dark|white|slate-(100|200|300|400|500|600|700|800|900))/,
    },
    {
      pattern: /dark:(bg|text|border)-(primary|secondary|background-dark|surface-dark|border-dark|white|slate-\d{3})/,
    },
  ],
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/container-queries'),
  ],
};