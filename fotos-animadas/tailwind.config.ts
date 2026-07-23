import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#F3EEE4",
        "cream-dark": "#EAE4D5",
        forest: "#173A2E",
        "forest-light": "#1F4A3A",
        gold: "#F2C744",
      },
      borderRadius: {
        xl2: "1.75rem",
      },
    },
  },
  plugins: [],
} satisfies Config;
