/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'on-secondary-fixed-variant': '#07521d',
        'on-secondary-container': '#2e7238',
        'surface-container-high': '#eaead1',
        'primary-fixed-dim': '#71d7cd',
        'primary-fixed': '#8ef4e9',
        'tertiary-container': '#cd9d6d',
        'on-secondary-fixed': '#002107',
        'surface': '#fbfbe2',
        'error-container': '#ffdad6',
        'on-surface': '#1b1d0e',
        'on-primary-fixed': '#00201d',
        'surface-bright': '#fbfbe2',
        'secondary-container': '#abf4ac',
        'background': '#fbfbe2',
        'inverse-surface': '#303221',
        'on-error-container': '#93000a',
        'inverse-on-surface': '#f2f2d9',
        'surface-container-lowest': '#ffffff',
        'secondary': '#286b33',
        'surface-dim': '#dbdcc3',
        'on-error': '#ffffff',
        'error': '#ba1a1a',
        'inverse-primary': '#71d7cd',
        'on-primary': '#ffffff',
        'tertiary-fixed-dim': '#f0bd8b',
        'surface-tint': '#006a63',
        'secondary-fixed-dim': '#90d792',
        'surface-container-low': '#f5f5dc',
        'on-tertiary': '#ffffff',
        'on-background': '#1b1d0e',
        'tertiary': '#7d562d',
        'secondary-fixed': '#abf4ac',
        'on-surface-variant': '#3d4947',
        'surface-container': '#efefd7',
        'on-secondary': '#ffffff',
        'outline': '#6d7a77',
        'on-primary-fixed-variant': '#00504a',
        'on-tertiary-container': '#56340e',
        'outline-variant': '#bdc9c6',
        'on-primary-container': '#00433f',
        'on-tertiary-fixed-variant': '#623f18',
        'surface-container-highest': '#e4e4cc',
        'tertiary-fixed': '#ffdcbd',
        'on-tertiary-fixed': '#2c1600',
        'primary-container': '#4db6ac',
        'primary': '#006a63',
        'surface-variant': '#e4e4cc'
      },
      fontFamily: {
        'headline': ['Manrope', 'sans-serif'],
        'body': ['Plus Jakarta Sans', 'sans-serif'],
        'label': ['Plus Jakarta Sans', 'sans-serif']
      },
      borderRadius: {
        'DEFAULT': '0.25rem',
        'lg': '0.5rem',
        'xl': '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
        'full': '9999px'
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'scale-in': 'scaleIn 0.3s ease-out',
        'count-up': 'countUp 1s ease-out',
        'pulse-subtle': 'pulseSubtle 2s ease-in-out infinite'
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.9)' },
          '100%': { opacity: '1', transform: 'scale(1)' }
        },
        countUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' }
        }
      }
    },
  },
  plugins: [],
}
