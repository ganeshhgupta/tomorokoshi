import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0D1F1F",
        surface: "#122828",
        "surface-elevated": "#1A3535",
        "primary-teal": "#2D9B9B",
        "secondary-sage": "#7BAE9F",
        "accent-gold": "#C9A96E",
        "text-primary": "#F7F4EF",
        "text-secondary": "#9BB5B5",
        "text-muted": "#5C8080",
        "layer-core": "#C9A96E",
        "layer-emotional": "#9B6B8A",
        "layer-cognitive": "#7BAE9F",
        "layer-relational": "#C4956A",
        "layer-biographical": "#8A7BAE",
        "layer-surface-pref": "#2D9B9B",
      },
      fontFamily: {
        serif: ["Cormorant Garamond", "Georgia", "serif"],
        sans: ["DM Sans", "system-ui", "sans-serif"],
      },
      animation: {
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "fade-up": "fadeUp 0.4s ease-out forwards",
        "fade-in": "fadeIn 0.4s ease-out forwards",
        breathe: "breathe 6s ease-in-out infinite",
        drift: "drift 8s ease-in-out infinite",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        breathe: {
          "0%, 100%": { transform: "scale(1)", opacity: "0.6" },
          "50%": { transform: "scale(1.06)", opacity: "1" },
        },
        drift: {
          "0%, 100%": { transform: "translateY(0px) translateX(0px)" },
          "33%": { transform: "translateY(-8px) translateX(4px)" },
          "66%": { transform: "translateY(4px) translateX(-4px)" },
        },
      },
      boxShadow: {
        "glow-teal": "0 0 30px rgba(45, 155, 155, 0.25)",
        "glow-gold": "0 0 30px rgba(201, 169, 110, 0.25)",
        card: "0 4px 24px rgba(0, 0, 0, 0.35)",
        "card-hover":
          "0 8px 40px rgba(0, 0, 0, 0.45), 0 0 20px rgba(45, 155, 155, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
