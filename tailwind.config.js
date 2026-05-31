/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // Enable dark mode
  theme: {
    extend: {
      colors: {
        // Dark theme colors
        background: '#0F172A', // Slate 900
        surface: 'rgba(30, 41, 59, 0.7)', // Slate 800 with opacity for glassmorphism
        border: 'rgba(255, 255, 255, 0.1)',
        primary: '#38BDF8', // Neon blue
        accent: '#10B981', // Emerald green
        text: '#F8FAFC', // Slate 50
        textMuted: '#94A3B8', // Slate 400
      },
    },
  },
  plugins: [],
}
