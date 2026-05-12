/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bb: {
          bg: "#050d08",
          panel: "#0D2818",
          surface: "#112e1b",
          border: "#1a4a28",
          gold: "#C9A84C",
          green: "#00ff41",
          dim: "#3d6b4a",
          red: "#ff3b3b",
          cyan: "#00d4ff",
          white: "#e8f0ea",
          muted: "#7aa384",
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', "monospace"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
