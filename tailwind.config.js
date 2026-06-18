/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        vault: {
          base: "#0b0d10",
          surface: "#14171c",
          raised: "#1a1e24",
          overlay: "#20242c",
          border: "#262b33",
          "border-hi": "#3a4150",
          text: "#e8eaed",
          muted: "#9aa0a8",
          faint: "#6b7280",
        },
        gold: {
          DEFAULT: "#f5b301",
          hover: "#ffc933",
          soft: "rgba(245,179,1,0.12)",
          ring: "rgba(245,179,1,0.35)",
        },
        jade: "#3dd68c",
        coral: "#ff6b6b",
        azure: "#4d9eff",
      },
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(245,179,1,0.35), 0 8px 30px -8px rgba(245,179,1,0.25)",
        panel: "0 16px 50px -12px rgba(0,0,0,0.7)",
        card: "0 2px 0 0 rgba(255,255,255,0.02), 0 8px 24px -10px rgba(0,0,0,0.6)",
      },
      backgroundImage: {
        "grid-faint":
          "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
        "gold-sweep":
          "linear-gradient(120deg, transparent 30%, rgba(245,179,1,0.5) 50%, transparent 70%)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-gold": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(245,179,1,0)" },
          "50%": { boxShadow: "0 0 0 6px rgba(245,179,1,0.18)" },
        },
        sweep: {
          "0%": { transform: "translateX(-120%)" },
          "100%": { transform: "translateX(120%)" },
        },
        "spin-slow": {
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.4s ease-out both",
        "pulse-gold": "pulse-gold 1.2s ease-in-out",
        sweep: "sweep 0.9s ease-out",
        "spin-slow": "spin-slow 1.2s linear infinite",
      },
    },
  },
  plugins: [],
};
