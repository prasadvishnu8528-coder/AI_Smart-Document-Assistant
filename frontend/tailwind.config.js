/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Manrope", "ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "sans-serif"] },
      colors: {
        ink: { DEFAULT: "#0B1F2A", soft: "#16303F" },
        brand: { 50: "#E8F6F7", 100: "#C9ECEE", 500: "#13929C", 600: "#0E7C86", 700: "#0A636B" },
      },
      keyframes: { rise: { from: { opacity: 0, transform: "translateY(6px)" }, to: { opacity: 1, transform: "none" } } },
      animation: { rise: "rise .25s ease-out" },
    },
  },
  plugins: [],
};
