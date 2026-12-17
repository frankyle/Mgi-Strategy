/** @type {import('tailwindcss').Config} */

// Every colour is a CSS variable (see src/index.css) so the whole app can swap
// between the Ember (orange) and Fluenta (lavender) themes without touching a
// single component. "<alpha-value>" keeps utilities like bg-accent/20 working.
const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: c("canvas"),   // page background
        panel: c("panel"),     // cards
        panel2: c("panel2"),   // inputs, wells, hover fills
        line: c("line"),       // hairlines
        ink: c("ink"),         // primary text
        muted: c("muted"),     // secondary text
        accent: c("accent"),   // brand colour (orange / violet)
        tint: c("tint"),       // soft version of the accent
        onaccent: c("onaccent"),
        pill: c("pill"),       // the black pill used for active nav
        pillink: c("pillink"),
        // pastel card fills
        tinta: c("tinta"),
        tintb: c("tintb"),
        tintc: c("tintc"),
        // older pages say "indigo"; it now follows the active theme's accent
        indigo: {
          50: c("a50"), 100: c("a100"), 200: c("a200"), 300: c("a300"), 400: c("a400"),
          500: c("a500"), 600: c("a600"), 700: c("a700"), 800: c("a800"), 900: c("a900"),
        },
        // trading meaning, never used as decoration
        long: c("long"),
        short: c("short"),
        steel: c("steel"),
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
        display: ['"Plus Jakarta Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"Plus Jakarta Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "28px",
      },
      boxShadow: {
        card: "0 1px 2px rgb(var(--c-shadow) / 0.04), 0 14px 34px -14px rgb(var(--c-shadow) / 0.16)",
      },
    },
  },
  plugins: [],
};
