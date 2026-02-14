import { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type ThemeId = 'light' | 'dark' | 'system';

type ThemeContextValue = {
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
  resolved: 'light' | 'dark';
};

const STORAGE_KEY = 'expense_tracker_theme';

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getStored(): ThemeId {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch (_) {}
  return 'system';
}

function resolveTheme(theme: ThemeId): 'light' | 'dark' {
  if (theme === 'light') return 'light';
  if (theme === 'dark') return 'dark';
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(getStored);
  const [resolved, setResolved] = useState<'light' | 'dark'>(() => resolveTheme(getStored()));

  const setTheme = useCallback((t: ThemeId) => {
    setThemeState(t);
    localStorage.setItem(STORAGE_KEY, t);
    setResolved(resolveTheme(t));
  }, []);

  useEffect(() => {
    const resolvedTheme = resolveTheme(theme);
    setResolved(resolvedTheme);
    document.documentElement.setAttribute('data-theme', resolvedTheme);
  }, [theme]);

  useEffect(() => {
    if (theme !== 'system') return;
    const m = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => {
      setResolved('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    };
    const off = () => {
      setResolved('light');
      document.documentElement.setAttribute('data-theme', 'light');
    };
    if (m.matches) on();
    else off();
    m.addEventListener('change', (e) => (e.matches ? on() : off()));
    return () => m.removeEventListener('change', (e) => (e.matches ? on() : off()));
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolved }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
