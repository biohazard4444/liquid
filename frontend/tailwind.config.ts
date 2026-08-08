import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    screens: {
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
    },
    extend: {
      colors: {
        surface: "#E5E7EB",
        muted: "#D1D5DB",
        accent: {
          DEFAULT: "#6fb6ed",
          hover: "#5aa0de",
          deep: "#4a8bc4",
          light: "#EBF5FB",
        },
        ink: "#111827",
        "ink-light": "#6B7280",
        "ink-faint": "#9CA3AF",
      },
      fontFamily: {
        sans: ["Montserrat", "Inter", "system-ui", "sans-serif"],
      },
      fontSize: {
        "xs": ["0.9375rem", { lineHeight: "1.5", fontWeight: "400" }],
        "display-mobile": ["2.5rem", { lineHeight: "1.15", fontWeight: "300", letterSpacing: "-0.01em" }],
        "display-desktop": ["4.5rem", { lineHeight: "1.1", fontWeight: "300", letterSpacing: "-0.02em" }],
        "h2-mobile": ["2rem", { lineHeight: "1.3", fontWeight: "300" }],
        "h2-desktop": ["2.75rem", { lineHeight: "1.25", fontWeight: "300" }],
        "h3": ["1.375rem", { lineHeight: "1.4", fontWeight: "300" }],
        "body": ["1.0625rem", { lineHeight: "1.7", fontWeight: "200" }],
        "body-lg": ["1.1875rem", { lineHeight: "1.7", fontWeight: "200" }],
        "caption": ["1rem", { lineHeight: "1.4", fontWeight: "400", letterSpacing: "0.1em" }],
        "price": ["1.75rem", { lineHeight: "1.2", fontWeight: "300" }],
      },
      spacing: {
        "section-sm": "4rem",
        "section-md": "5rem",
        "section-lg": "7rem",
        "section-xl": "9rem",
        "card-gap": "1.25rem",
      },
      borderRadius: {
        card: "0.75rem",
        pill: "9999px",
      },
      boxShadow: {
        card: "0 1px 3px rgba(0,0,0,0.06)",
        "card-hover": "0 8px 24px rgba(111,182,237,0.10)",
      },
      transitionDuration: {
        DEFAULT: "300ms",
      },
      maxWidth: {
        content: "72rem",
      },
      zIndex: {
        content: "10",
        dropdown: "30",
        overlay: "40",
        modal: "50",
        dialog: "90",
        toast: "100",
        preloader: "999",
      },
      keyframes: {
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in-up": "fade-in-up 0.6s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;
