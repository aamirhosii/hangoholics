import type { Config } from "tailwindcss"

const config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "*.{js,ts,jsx,tsx,mdx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      maxWidth: {
        screen: "100vw",
      },
      fontFamily: {
        sans: ["var(--font-source-sans)", "sans-serif"],
        heading: ["var(--font-playfair)", "serif"],
        body: ["var(--font-source-sans)", "sans-serif"],
        serif: ["var(--font-lora)", "serif"],
        playfair: ["var(--font-playfair)", "serif"],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "#3e3446",
          dark: "#302938",
          light: "#e3d9f0",
          50: "#f8f5fb",
          100: "#e3d9f0",
          200: "#cdb4e0",
          300: "#b68fd0",
          400: "#9b7cb0",
          500: "#7d6490",
          600: "#5f4c70",
          700: "#3e3446",
          800: "#2a2330",
          900: "#1a1620",
        },
        secondary: {
          DEFAULT: "#a97db4",
          light: "#d8c2e0",
          dark: "#7d5a8c",
        },
        brand: {
          DEFAULT: "#3e3446",
          dark: "#302938",
          light: "#e3d9f0",
          50: "#f8f5fb",
          100: "#e3d9f0",
          200: "#cdb4e0",
          300: "#b68fd0",
          400: "#9b7cb0",
          500: "#7d6490",
          600: "#5f4c70",
          700: "#3e3446",
          800: "#2a2330",
          900: "#1a1620",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        wiggle: {
          "0%, 100%": { transform: "rotate(-3deg)" },
          "50%": { transform: "rotate(3deg)" },
        },
        bounce: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-5px)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        wiggle: "wiggle 1s ease-in-out infinite",
        bounce: "bounce 1s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config

export default config
