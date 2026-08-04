import React from "react";
import { Icon, ICON } from "../icons";

interface HeaderProps {
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

export default function Header({ isDarkMode, onToggleTheme }: HeaderProps) {
  return (
    <header
      className="absolute inset-0 flex items-center justify-between bg-transparent transition-colors duration-250"
      id="app-header"
    >
      {/* Left section: Branding */}
      <div className="flex items-center" style={{ paddingLeft: 32 }}>
        <div className="flex flex-col items-center justify-center select-none">
          <svg
            width="40"
            height="20"
            viewBox="0 0 100 55"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M 35 50 A 15 15 0 0 1 65 50 Z" fill="#f97316" />
            <polygon points="50,10 48,32 52,32" fill="#f97316" />
            <polygon points="32,18 39,34 42,32" fill="#f97316" />
            <polygon points="68,18 61,34 58,32" fill="#f97316" />
            <polygon points="15,30 30,40 33,37" fill="#f97316" />
            <polygon points="85,30 70,40 67,37" fill="#f97316" />
            <polygon points="2,48 24,46 24,50" fill="#f97316" />
            <polygon points="98,48 76,46 76,50" fill="#f97316" />
          </svg>
          <div className="font-display font-semibold text-xs tracking-wider text-m3-on-surface leading-none mt-1">
            SUNRISE
          </div>
          <div className="font-display text-[6px] font-medium tracking-[0.2em] text-m3-on-surface-variant uppercase leading-none mt-1">
            - HOTEL & RESORT -
          </div>
        </div>
      </div>

      {/* Right section: Utility icons + Avatar */}
      <div
        className="flex items-center"
        style={{ gap: 24, paddingRight: 32 }}
      >
        <button
          onClick={onToggleTheme}
          className="flex h-10 w-10 items-center justify-center rounded-full text-m3-on-surface-variant hover:text-m3-primary transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-m3-primary/40"
          id="btn-theme-toggle"
          title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          <Icon name={isDarkMode ? "sun" : "moon"} size={ICON.lg} />
        </button>

        <button
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-m3-on-surface-variant hover:text-m3-primary transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-m3-primary/40"
          id="btn-notifications"
          title="Notifications"
        >
          <Icon name="bell" size={ICON.lg} />
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-m3-surface" />
        </button>

        <button
          className="flex h-10 w-10 items-center justify-center rounded-full text-m3-on-surface-variant hover:text-m3-primary transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-m3-primary/40"
          id="btn-settings"
          title="System Settings"
        >
          <Icon name="settings" size={ICON.lg} />
        </button>

        {/* User avatar */}
        <div
          className="flex h-10 w-10 items-center justify-center rounded-full bg-m3-primary-container font-display text-xs font-semibold text-m3-on-primary-container select-none"
          id="user-avatar"
        >
          JD
        </div>
      </div>
    </header>
  );
}
