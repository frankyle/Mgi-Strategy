// ThemeContext.jsx — remembers which colour theme the visitor picked.
//   ember   : warm grey canvas, orange accent
//   fluenta : lavender-to-pink canvas, violet accent
// The choice is stored on <html data-theme="…"> (CSS in index.css does the
// rest) and in localStorage so it survives a refresh.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "mgi-theme";
export const THEMES = [
  { id: "ember", label: "Ember", dot: "#E8692B", meta: "#EEEDF1" },
  { id: "fluenta", label: "Fluenta", dot: "#6F5CE8", meta: "#E8E4FA" },
];

const ThemeContext = createContext({ theme: "ember", setTheme: () => {} });

function readSaved() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return THEMES.some((t) => t.id === saved) ? saved : "ember";
  } catch {
    return "ember";
  }
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readSaved);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    const current = THEMES.find((t) => t.id === theme);
    if (meta && current) meta.setAttribute("content", current.meta);
  }, [theme]);

  const setTheme = useCallback((next) => {
    setThemeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private mode: the theme still applies for this visit */
    }
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
