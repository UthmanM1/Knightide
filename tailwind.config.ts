import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Palette from the Knightide 3D design (artifact): near-black greens, electric lime.
        ink: {
          950: "#070a07", // page background (--bg)
          900: "#0e130e", // deep surface (--s1)
          800: "#141b14", // card surface (--s2)
          700: "#1b251b", // raised surface (--s3)
          600: "#253222", // borders (≈ lime line on dark)
          500: "#34432f", // stronger borders / dividers
        },
        lime: {
          DEFAULT: "#c6ff2e",
          400: "#d4ff5c",
          500: "#c6ff2e",
          600: "#9fe01a",
          ink: "#0a1200",
        },
        amber: {
          DEFAULT: "#e0b95c",
          400: "#ebca7c",
          500: "#e0b95c",
          600: "#c99f42",
        },
        cyan: {
          DEFAULT: "#7fe8ff",
          400: "#a3efff",
          500: "#7fe8ff",
        },
        mist: {
          100: "#eef3e8", // text
          300: "#c7cfc0",
          400: "#9aa596", // muted text
          500: "#7f8a7b",
          600: "#626b5f",
        },
        danger: {
          bg: "#3a1414",
          border: "#5c2020",
          text: "#f0b4ae",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        sans: ["var(--font-sans)", "sans-serif"],
      },
      letterSpacing: {
        widest2: "0.18em",
      },
      maxWidth: {
        content: "1240px",
      },
      // Softer corners to match the 3D design (was 2px / 6px).
      borderRadius: {
        sm: "8px",
        md: "12px",
      },
      borderColor: {
        line: "rgba(198,255,46,.14)",
      },
      transitionTimingFunction: {
        knight: "cubic-bezier(.2,.7,.2,1)",
      },
    },
  },
  plugins: [],
};

export default config;
