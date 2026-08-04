import React from "react";
import { NavTab } from "../types";
import { Icon, ICON, NAV_ITEMS } from "../icons";

interface SideRailProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
}

/**
 * Navigation for the four tabs. Renders as a floating purple rail pinned to
 * the left edge on desktop (lg+), and as a fixed bottom tab bar below that —
 * the rail is `hidden lg:flex` with nothing else standing in for it under
 * 1024px, so without this second layout mobile/tablet have no way to switch
 * tabs at all.
 */
export default function SideRail({ activeTab, onChangeTab }: SideRailProps) {
  return (
    <>
      {/* Desktop: floating rail, vertically centred on the left edge */}
      <div
        className="hidden lg:flex absolute left-0 top-1/2 z-20 -translate-y-1/2 flex-col items-center rounded-r-[28px] py-[28px]"
        style={{
          width: 76,
          backgroundImage: "linear-gradient(180deg, #7B6CF0 0%, #5B4BD6 100%)",
        }}
        id="side-rail"
      >
        <nav className="flex flex-col items-center justify-center gap-[10px]">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeTab(item.id)}
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-11 w-11 items-center justify-center rounded-[16px] outline-none transition-all duration-200 cursor-pointer focus-visible:ring-2 focus-visible:ring-white/70 ${
                  isActive
                    ? "bg-m3-background text-[#5B4EE8]"
                    : "text-white/80 hover:bg-white/15 hover:text-white"
                }`}
                style={
                  isActive
                    ? {
                        filter:
                          "drop-shadow(0px 10px 7.5px rgba(77,23,154,0.2)) drop-shadow(0px 4px 3px rgba(77,23,154,0.2))",
                      }
                    : undefined
                }
              >
                <Icon name={item.icon} size={ICON.lg} />
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile / tablet: fixed bottom tab bar, same tab state */}
      <nav
        className="lg:hidden fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t border-m3-outline-variant/40 bg-m3-surface"
        style={{
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          boxShadow: "0 -2px 12px rgba(15,23,42,0.06)",
        }}
        id="bottom-tab-bar"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChangeTab(item.id)}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 outline-none transition-colors duration-200 cursor-pointer focus-visible:ring-2 focus-visible:ring-m3-primary/40 ${
                isActive ? "text-m3-primary" : "text-m3-on-surface-variant"
              }`}
            >
              <Icon name={item.icon} size={ICON.lg} />
              <span className="type-caption text-[10px] normal-case tracking-normal font-medium">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
