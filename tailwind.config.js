/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: "var(--accent)",
          hover: "var(--accent-hover)",
          deep: "var(--accent-deep)",
          tint: "var(--accent-tint)",
          soft: "var(--accent-soft)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          hover: "var(--secondary-hover)",
          deep: "var(--secondary-deep)",
          tint: "var(--secondary-tint)",
          soft: "var(--secondary-soft)",
        },
        ink: "var(--ink)",
      },
      fontFamily: {
        script: ["Parisienne", "cursive"],
        sans: ["Cantarell", "sans-serif"],
      },
    },
  },
  plugins: [],
};
