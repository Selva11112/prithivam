/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        midnight: {
          outer: "#050508",
          app: "#0A0A0F",
          card: "rgba(20,20,29,0.88)",
          inner: "rgba(29,29,41,0.75)",
        },
        ivory: {
          app: "#FAF7F2",
          card: "#FFFFFF",
          inner: "#F4EEE5",
        },
        aurelia: {
          gold: "#D9B978",
          goldBright: "#F3D9A4",
          goldDeep: "#A67C37",
          rose: "#E5A5A5",
          roseDeep: "#B86B77",
          emerald: "#34D399",
          coral: "#FB7185",
          textMain: "#F7F5F0",
          textMuted: "#9A98A6",
          textDark: "#1C1917",
          borderGold: "rgba(217,185,120,0.22)",
        },
      },
      fontFamily: {
        serif: ["CormorantGaramond_600SemiBold"],
        sans: ["Inter_400Regular"],
        medium: ["Inter_500Medium"],
        semibold: ["Inter_600SemiBold"],
        bold: ["Inter_700Bold"],
      },
    },
  },
  plugins: [],
};
