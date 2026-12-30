import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState
} from "react";
import { Localstorage } from "@/data/storage";
import { syncHeyBootCookies } from "@/helpers/heyBootCookies";
import { readStorageForRender } from "@/helpers/ssr/serverStorage";
import {
  applyResolvedTheme,
  DEFAULT_THEME_PREFERENCE,
  isThemePreference,
  type ResolvedTheme,
  resolveThemePreference,
  type ThemePreference
} from "@/helpers/themePreference";

interface ThemeContextValue {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
  theme: ResolvedTheme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

interface ThemeProviderProps {
  children: ReactNode;
}

const readStoredPreference = (): ThemePreference => {
  try {
    const saved = readStorageForRender(Localstorage.Theme);
    return isThemePreference(saved) ? saved : DEFAULT_THEME_PREFERENCE;
  } catch {
    return DEFAULT_THEME_PREFERENCE;
  }
};

export const ThemeProvider = ({ children }: ThemeProviderProps) => {
  const [preference, setPreferenceState] =
    useState<ThemePreference>(readStoredPreference);
  const [theme, setTheme] = useState<ResolvedTheme>(() =>
    resolveThemePreference(readStoredPreference())
  );

  useLayoutEffect(() => {
    const applyPreference = (nextPreference: ThemePreference) => {
      const resolved = resolveThemePreference(nextPreference);
      setTheme(resolved);
      applyResolvedTheme(resolved);
    };

    applyPreference(preference);

    try {
      localStorage.setItem(Localstorage.Theme, preference);
    } catch {
      // Private / restricted WebKit modes can block storage.
    }

    syncHeyBootCookies({ themePreference: preference });

    if (preference !== "system") {
      return;
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemThemeChange = () => {
      applyPreference("system");
    };

    media.addEventListener("change", handleSystemThemeChange);

    return () => {
      media.removeEventListener("change", handleSystemThemeChange);
    };
  }, [preference]);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setPreferenceState((current) => {
      if (current === "system") {
        return resolveThemePreference("system") === "dark" ? "light" : "dark";
      }

      return current === "light" ? "dark" : "light";
    });
  }, []);

  const value = useMemo(
    () => ({ preference, setPreference, theme, toggleTheme }),
    [preference, setPreference, theme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
