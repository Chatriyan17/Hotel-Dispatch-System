import React from "react";
import { NavTab } from "./types";

/**
 * Single source of truth for iconography.
 *
 * Icons come from Flaticon UIcons (Regular Rounded, `fi-rr-*`) — an icon font,
 * chosen to match the rounded geometry of the app's radius scale. The font is
 * loaded once in `main.tsx`.
 *
 * Render icons through <Icon />, never by hand-writing `fi-rr-…` classes: the
 * `IconName` union below is the typo guard. An icon font fails *silently* on a
 * bad class (you get a blank box, not an error), so the compiler is the only
 * thing standing between a rename and an invisible icon. Every name here has
 * been verified to exist in the installed package.
 *
 * Weight is a property of the font style, not a per-icon prop — there is no
 * stroke-width knob. Emphasis is expressed through color and background.
 */

/** Every icon the app is allowed to use. Add here after verifying it exists. */
export type IconName =
  // categories
  | "box"
  | "utensils"
  | "bed"
  | "room-service"
  // navigation
  | "apps"
  | "layers"
  | "time-past"
  | "stats"
  // header
  | "bell"
  | "settings"
  | "sun"
  | "moon"
  // controls
  | "plus"
  | "filter"
  | "sort-alt"
  | "list"
  | "check"
  | "cross"
  | "cross-small"
  | "angle-right"
  | "angle-down"
  | "menu-dots-vertical"
  | "grip-dots-vertical"
  | "trash"
  | "play"
  // status / meaning
  | "bolt"
  | "exclamation"
  | "shield-exclamation"
  | "triangle-warning"
  | "sparkles"
  | "truck-side"
  | "user"
  | "clock"
  | "marker"
  | "info";

/** Size scale. Anything outside this set is a bug, not a design decision. */
export const ICON = {
  /** 14 — inline glyphs inside chips, badges, dense metadata rows */
  xs: 14,
  /** 16 — icon buttons and toolbar controls */
  sm: 16,
  /** 18 — category tiles in list/grid rows, modal section markers */
  md: 18,
  /** 20 — header utilities and primary navigation */
  lg: 20,
  /** 32 — empty-state illustrations */
  empty: 32,
} as const;

interface IconProps {
  name: IconName;
  /** Pick from ICON. Defaults to the toolbar-control size. */
  size?: number;
  className?: string;
  title?: string;
}

/**
 * Renders a UIcons glyph in a square box matching `size`, so it occupies the
 * same layout footprint an equivalently-sized SVG would. `line-height: 1` and
 * the flex centering keep the glyph from riding the text baseline.
 */
export function Icon({ name, size = ICON.sm, className = "", title }: IconProps) {
  return (
    <i
      className={`fi fi-rr-${name} ${className}`}
      style={{
        fontSize: size,
        lineHeight: 1,
        width: size,
        height: size,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontStyle: "normal",
      }}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      aria-label={title}
    />
  );
}

/**
 * Request category → glyph + soft tint for its rounded icon tile.
 *
 * Each tint carries a dark-mode pair: the light 100/600 ramp turns muddy on a
 * dark surface, so dark mode uses a translucent 500 wash with a 300-weight
 * glyph to hold contrast without glowing.
 */
export const CATEGORY_STYLE: Record<
  string,
  { icon: IconName; tint: string }
> = {
  Supplies: {
    icon: "box",
    tint: "bg-slate-100 text-slate-600 dark:bg-slate-400/15 dark:text-slate-300",
  },
  "Food & Drinks": {
    icon: "utensils",
    tint: "bg-amber-100 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300",
  },
  "In-room Activity": {
    icon: "bed",
    tint: "bg-rose-100 text-rose-600 dark:bg-rose-400/15 dark:text-rose-300",
  },
  Pickups: {
    icon: "room-service",
    tint: "bg-violet-100 text-violet-600 dark:bg-violet-400/15 dark:text-violet-300",
  },
};

/** Fallback for a category not present in the map above. */
export const CATEGORY_FALLBACK: { icon: IconName; tint: string } = {
  icon: "box",
  tint: "bg-slate-100 text-slate-600 dark:bg-slate-400/15 dark:text-slate-300",
};

/** Resolve a category to its glyph + tint, never undefined. */
export function categoryStyle(type: string) {
  return CATEGORY_STYLE[type] ?? CATEGORY_FALLBACK;
}

/** Navigation destinations, shared by every surface that renders nav. */
export const NAV_ITEMS: { id: NavTab; icon: IconName; label: string }[] = [
  { id: "Overview", icon: "apps", label: "Overview" },
  { id: "Operations", icon: "layers", label: "Operations" },
  { id: "History", icon: "time-past", label: "History" },
  { id: "Analytics", icon: "stats", label: "Analytics" },
];
