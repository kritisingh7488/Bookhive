/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Primary Burgundy System
        burgundy: {
          deep: '#641E35',     // Primary brand color, important buttons, active states
          DEFAULT: '#641E35',
          wine: '#7D2946',     // Hover states, secondary emphasis, gradients
          dark: '#421324',     // Dark text accents, deep backgrounds, selected elements
        },
        // Warm & Soft Cream System
        cream: {
          warm: '#FFF8F0',     // Main page background and reading surfaces
          DEFAULT: '#FFF8F0',
          soft: '#F5EBDD',     // Secondary backgrounds and card surfaces
          light: '#FFFDFB',    // Highlight card surfaces
        },
        // Dusty Pink & Accent Rose System
        pink: {
          dusty: '#D9A0AD',    // Decorative accents, soft highlights, badges
          DEFAULT: '#D9A0AD',
          blush: '#F0D6DC',    // Soft cards, input backgrounds, secondary surfaces
          rose: '#B9788B',     // Icons, borders, secondary buttons
        },
        // Text & Structural Tokens
        mainText: '#3B2029',   // Headings and primary body text
        mutedText: '#795D65',  // Supporting text and descriptions
        clayBorder: '#E5CAD1', // Soft clay boundary

        // Semantic compatibility mappings to gracefully absorb any legacy color references
        parchment: {
          light: '#FFFDFB',
          DEFAULT: '#FFF8F0',
          dark: '#F5EBDD',
        },
        leather: {
          light: '#7D2946',
          DEFAULT: '#641E35',
          dark: '#421324',
        },
        walnut: {
          light: '#D9A0AD',
          DEFAULT: '#B9788B',
          dark: '#641E35',
        },
        espresso: {
          light: '#795D65',
          DEFAULT: '#3B2029',
          dark: '#421324',
        },
        warmBorder: '#E5CAD1',
        creamMuted: '#795D65',
      },
      fontFamily: {
        serif: ['Merriweather', 'Playfair Display', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        // Claymorphic Sculpted Shadows
        'clay-card': '0 10px 25px -5px rgba(100, 30, 53, 0.08), 0 8px 10px -6px rgba(100, 30, 53, 0.04), inset 0 1px 1px 0 rgba(255, 255, 255, 0.9), inset 0 -2px 4px 0 rgba(100, 30, 53, 0.05)',
        'clay-card-hover': '0 16px 32px -6px rgba(100, 30, 53, 0.12), 0 8px 16px -4px rgba(100, 30, 53, 0.06), inset 0 1px 2px 0 rgba(255, 255, 255, 0.95), inset 0 -2px 5px 0 rgba(100, 30, 53, 0.07)',
        'clay-card-floating': '0 20px 40px -8px rgba(100, 30, 53, 0.16), 0 10px 20px -5px rgba(100, 30, 53, 0.08), inset 0 2px 2px 0 rgba(255, 255, 255, 0.95), inset 0 -3px 6px 0 rgba(100, 30, 53, 0.09)',
        'clay-btn': '0 6px 16px -2px rgba(100, 30, 53, 0.35), inset 0 1px 1px 0 rgba(255, 255, 255, 0.35), inset 0 -2px 4px 0 rgba(66, 19, 36, 0.4)',
        'clay-btn-active': 'inset 0 3px 6px 0 rgba(66, 19, 36, 0.45), 0 2px 6px -1px rgba(100, 30, 53, 0.2)',
        'clay-btn-secondary': '0 4px 12px -1px rgba(100, 30, 53, 0.08), inset 0 1px 1px 0 rgba(255, 255, 255, 0.9), inset 0 -2px 4px 0 rgba(100, 30, 53, 0.05)',
        'clay-input': 'inset 0 2px 4px 0 rgba(100, 30, 53, 0.06), inset 0 1px 2px 0 rgba(100, 30, 53, 0.04), 0 1px 2px 0 rgba(255, 255, 255, 0.8)',
        'clay-badge': '0 2px 6px 0 rgba(100, 30, 53, 0.08), inset 0 1px 1px 0 rgba(255, 255, 255, 0.8)',
        
        // Legacy book shadow backward compatibility
        'book': '0 10px 25px -5px rgba(100, 30, 53, 0.08), 0 8px 10px -6px rgba(100, 30, 53, 0.04), inset 0 1px 1px 0 rgba(255, 255, 255, 0.9)',
        'book-lg': '0 20px 40px -8px rgba(100, 30, 53, 0.16), 0 10px 20px -5px rgba(100, 30, 53, 0.08), inset 0 2px 2px 0 rgba(255, 255, 255, 0.95)',
      },
    },
  },
  plugins: [],
};
