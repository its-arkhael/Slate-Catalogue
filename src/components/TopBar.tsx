import React, { useEffect, useRef, useState } from 'react';
import { LogOut, Moon, Pencil, Settings, Sun } from 'lucide-react';
import type { RoutePath, SlateUser } from '../types/slate';

interface TopBarProps {
  currentRoute: RoutePath;
  user: SlateUser | null;
  displayTheme: 'drafting-light' | 'drafting-dark';
  onToggleDisplayTheme: () => void;
  onNavigate: (route: RoutePath) => void;
  onOpenEditProfile: () => void;
  onLogout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentRoute,
  user,
  displayTheme,
  onToggleDisplayTheme,
  onNavigate,
  onOpenEditProfile,
  onLogout,
}) => {
  const isInvertedDark = displayTheme === 'drafting-dark';
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement | null>(null);

  const inCalculatorFlow =
    currentRoute === '/calculator' ||
    currentRoute === '/checkout' ||
    currentRoute === '/receipt';
  const inUploaderFlow = currentRoute === '/uploader';

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const linkClass = (active: boolean) =>
    `font-ui text-sm font-semibold whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 cursor-pointer ${
      active
        ? 'text-[#ffb606] border-[#ffb606]'
        : 'text-[#fbf8ef]/85 border-transparent hover:text-[#ffb606] hover:border-[#6c7476]'
    }`;

  const separator = (
    <span
      aria-hidden="true"
      className="font-mono-tabular text-xs text-[#6c7476] select-none shrink-0"
    >
      &gt;
    </span>
  );

  return (
    <header className="no-print w-full bg-[#1b1e20] text-[#fbf8ef] border-b-2 border-[#ffb606]">
      <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark + Dynamic File-Path Navigation separated by '>' */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="font-display text-2xl font-bold tracking-wider uppercase text-[#ffb606] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#fbf8ef] transition-colors duration-150"
          >
            SLATE CATALOGUE
          </button>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-3 min-w-0"
          >
            {separator}
            <button
              type="button"
              onClick={() => onNavigate('/catalogue')}
              className={linkClass(currentRoute === '/catalogue')}
            >
              Catalogue
            </button>

            {user && (
              <>
                {separator}
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard')}
                  className={linkClass(currentRoute === '/dashboard')}
                >
                  Dashboard
                </button>

                {inCalculatorFlow && (
                  <>
                    {separator}
                    <button
                      type="button"
                      onClick={() => onNavigate('/calculator')}
                      className={linkClass(true)}
                    >
                      Calculator
                    </button>
                  </>
                )}

                {inUploaderFlow && (
                  <>
                    {separator}
                    <button
                      type="button"
                      onClick={() => onNavigate('/uploader')}
                      className={linkClass(true)}
                    >
                      Update Prices
                    </button>
                  </>
                )}
              </>
            )}
          </nav>
        </div>

        {/* Zone 2: Settings Dropdown (left of Sign Out) & Red-Filled Sign Out */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <>
              <div className="relative" ref={settingsRef}>
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={settingsOpen}
                  aria-label="Settings"
                  onClick={() => setSettingsOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-display tracking-wider uppercase border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    settingsOpen
                      ? 'bg-[#2f3640] text-[#ffb606] border-[#ffb606]'
                      : 'bg-[#2f3640] text-[#fbf8ef] border-[#6c7476] hover:border-[#ffb606] hover:text-[#ffb606]'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  <span className="hidden sm:inline">Settings</span>
                </button>

                {settingsOpen && (
                  <div
                    role="menu"
                    aria-label="Account Settings Menu"
                    data-theme={displayTheme}
                    className="absolute right-0 mt-2 w-64 bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border-2 border-[#1b1e20] dark:border-[#ffb606] z-40"
                  >
                    <div className="px-3.5 py-2 bg-[#1b1e20] dark:bg-[#2f3640] text-[#ffb606] font-mono-tabular text-[11px] uppercase tracking-wider border-b border-[#1b1e20] dark:border-[#6c7476]">
                      Workspace Settings
                    </div>

                    {/* Display Theme — Strictly frontend-only inverted Citrus Garden toggle */}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => onToggleDisplayTheme()}
                      className="w-full px-3.5 py-3 text-left flex items-center justify-between gap-2 bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] hover:bg-[#f3eedc] dark:hover:bg-[#2f3640] border-b border-[#6c7476]/40 transition-colors duration-150 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider">
                        {isInvertedDark ? (
                          <Moon className="w-4 h-4 text-[#ffb606]" />
                        ) : (
                          <Sun className="w-4 h-4 text-[#f26419]" />
                        )}
                        <span>Display Theme</span>
                      </span>
                      <span className="font-mono-tabular text-[10px] uppercase px-2 py-0.5 border border-[#1b1e20] dark:border-[#ffb606] bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#ffb606]">
                        {isInvertedDark ? 'Inverted' : 'Vellum'}
                      </span>
                    </button>

                    {/* Edit Profile Popup Trigger */}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSettingsOpen(false);
                        onOpenEditProfile();
                      }}
                      className="w-full px-3.5 py-3 text-left flex items-center gap-2.5 bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] hover:bg-[#f3eedc] dark:hover:bg-[#2f3640] transition-colors duration-150 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4 text-[#005f73] dark:text-[#ffb606]" />
                      <span className="text-xs font-semibold uppercase tracking-wider">
                        Edit Profile
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onLogout}
                className="font-display inline-flex items-center gap-2 px-4 py-2 text-xs tracking-wider uppercase bg-[#f26419] text-[#fbf8ef] border border-[#4e3629] hover:bg-[#4e3629] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleDisplayTheme()}
                aria-label="Toggle Display Theme"
                title={isInvertedDark ? 'Switch to Light Vellum Theme' : 'Switch to Inverted Dark Theme'}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono-tabular uppercase tracking-wider bg-[#2f3640] text-[#fbf8ef] border border-[#6c7476] hover:border-[#ffb606] hover:text-[#ffb606] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isInvertedDark ? (
                  <Moon className="w-3.5 h-3.5 text-[#ffb606]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#ffb606]" />
                )}
                <span className="hidden sm:inline">{isInvertedDark ? 'Inverted' : 'Vellum'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/auth')}
                className="font-display px-4 py-2 text-xs tracking-wider uppercase bg-[#005f73] text-[#fbf8ef] border border-[#0081a7] hover:bg-[#0081a7] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Account Entry
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Compact mobile file-path navigation row */}
      <div className="md:hidden border-t border-[#2f3640] px-4 py-2 flex items-center gap-2.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => onNavigate('/catalogue')}
          className={linkClass(currentRoute === '/catalogue')}
        >
          Catalogue
        </button>
        {user && (
          <>
            {separator}
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className={linkClass(currentRoute === '/dashboard')}
            >
              Dashboard
            </button>
            {inCalculatorFlow && (
              <>
                {separator}
                <button
                  type="button"
                  onClick={() => onNavigate('/calculator')}
                  className={linkClass(true)}
                >
                  Calculator
                </button>
              </>
            )}
            {inUploaderFlow && (
              <>
                {separator}
                <button
                  type="button"
                  onClick={() => onNavigate('/uploader')}
                  className={linkClass(true)}
                >
                  Update Prices
                </button>
              </>
            )}
          </>
        )}
      </div>
    </header>
  );
};
