/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    content: ["./index.html", "./src/**/*.{js,jsx}", "*.{js,ts,jsx,tsx,mdx}"],
    theme: {
      container: {
        center: true,
        padding: "2rem",
        screens: {
          "2xl": "1400px",
        },
      },
      extend: {
        colors: {
          border: "#bdbdbd",
          input: "#bdbdbd",
          ring: "#e53935",
          background: "#fff",
          foreground: "#111111",
          primary: {
            DEFAULT: "#e53935",
            dark: "#b71c1c",
            foreground: "#fff",
          },
          secondary: {
            DEFAULT: "#bdbdbd",
            foreground: "#111111",
          },
          destructive: {
            DEFAULT: "#b71c1c",
            foreground: "#fff",
          },
          muted: {
            DEFAULT: "#bdbdbd",
            foreground: "#757575",
          },
          accent: {
            DEFAULT: "#bdbdbd",
            foreground: "#111111",
          },
          popover: {
            DEFAULT: "#fff",
            foreground: "#111111",
          },
          card: {
            DEFAULT: "#fff",
            foreground: "#111111",
          },
          sidebar: {
            DEFAULT: "hsl(var(--sidebar))",
            foreground: "hsl(var(--sidebar-foreground))",
            border: "hsl(var(--sidebar-border))",
            primary: "hsl(var(--sidebar-primary))",
            "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
            accent: "hsl(var(--sidebar-accent))",
            "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
            ring: "hsl(var(--sidebar-ring))",
          },
        },
        borderRadius: {
          lg: "var(--radius)",
          md: "calc(var(--radius) - 2px)",
          sm: "calc(var(--radius) - 4px)",
        },
        keyframes: {
          "accordion-down": {
            from: { height: 0 },
            to: { height: "var(--radix-accordion-content-height)" },
          },
          "accordion-up": {
            from: { height: "var(--radix-accordion-content-height)" },
            to: { height: 0 },
          },
        },
        animation: {
          "accordion-down": "accordion-down 0.2s ease-out",
          "accordion-up": "accordion-up 0.2s ease-out",
        },
      },
    },
    plugins: [require("tailwindcss-animate")],
  }
