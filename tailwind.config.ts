import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      colors: {
        obsidian: {
          950: "#07090C",
          900: "#0B0E13",
          850: "#10141B",
          800: "#151A23",
          750: "#1C222E",
        },
      },
      boxShadow: {
        "glow-emerald": "0 0 40px -12px rgba(16, 185, 129, 0.35)",
        "glow-amber": "0 0 40px -12px rgba(245, 158, 11, 0.35)",
        "glow-red": "0 0 40px -12px rgba(239, 68, 68, 0.35)",
        "card-dark": "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 32px -16px rgba(0,0,0,0.65)",
      },
    },
  },
  plugins: [],
};
export default config;
