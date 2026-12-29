import React from 'react';
import { Sun, Moon } from 'lucide-react';
import useThemeStore from '../../store/themeStore';

export default function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useThemeStore();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? 'Switch to Light Theme' : 'Switch to Midnight Dark Theme'}
      aria-label="Toggle color theme"
      className={`px-3 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-gray-800 flex items-center gap-1.5 text-xs font-bold shadow-xs transition ${className}`}
    >
      {isDark ? (
        <>
          <Sun className="w-4 h-4 text-amber-400" />
          <span>Light</span>
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 text-gray-800" />
          <span>Dark</span>
        </>
      )}
    </button>
  );
}
