import React, { useState, useEffect, useRef } from "react";
import { GuestRequest, getMaxTimeForRequest } from "../types";
import { Icon, ICON, IconName, categoryStyle } from "../icons";

interface FilterState {
  priority: string[];
  status: string[];
  type: string[];
  waitingTime: string | null;
}

const initialFilterState: FilterState = {
  priority: [],
  status: [],
  type: [],
  waitingTime: null,
};

interface RequestsColumnProps {
  requests: GuestRequest[];
  onAddRequestClick: () => void;
  onAddToTrip: (reqId: string) => void;
  onRequestClick: (req: GuestRequest) => void;
}

export default function RequestsColumn({
  requests,
  onAddRequestClick,
  onAddToTrip,
  onRequestClick,
}: RequestsColumnProps) {
  const [sortOrder, setSortOrder] = useState<"time" | "room">("time");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedFloor, setSelectedFloor] = useState("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");

  const [filters, setFilters] = useState<FilterState>(initialFilterState);
  const [pendingFilters, setPendingFilters] =
    useState<FilterState>(initialFilterState);

  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showFilters) {
        setShowFilters(false);
        setPendingFilters(filters);
      }
    };
    if (showFilters) {
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showFilters, filters]);

  // Trap focus basic implementation
  useEffect(() => {
    if (showFilters && panelRef.current) {
      const focusableElements = panelRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (focusableElements.length === 0) return;
      const firstElement = focusableElements[0] as HTMLElement;
      const lastElement = focusableElements[
        focusableElements.length - 1
      ] as HTMLElement;

      const handleTabKey = (e: KeyboardEvent) => {
        if (e.key === "Tab") {
          if (e.shiftKey) {
            if (
              document.activeElement === firstElement ||
              !panelRef.current?.contains(document.activeElement)
            ) {
              e.preventDefault();
              lastElement.focus();
            }
          } else {
            if (
              document.activeElement === lastElement ||
              !panelRef.current?.contains(document.activeElement)
            ) {
              e.preventDefault();
              firstElement.focus();
            }
          }
        }
      };

      panelRef.current.addEventListener("keydown", handleTabKey);
      // set focus to the first focusable element initially
      firstElement.focus();
      return () => {
        if (panelRef.current)
          panelRef.current.removeEventListener("keydown", handleTabKey);
      };
    }
  }, [showFilters]);

  // Filter requests that are "unassigned" (for top stats)
  const unassignedRequests = requests.filter((r) => r.status === "unassigned");

  // Calculate stats based on unassigned
  const totalIncoming = unassignedRequests.length;
  const criticalAlerts = unassignedRequests.filter((r) => {
    const timeRemaining = getMaxTimeForRequest(r.type) - r.elapsedSeconds;
    return r.isCritical || timeRemaining <= 300;
  }).length;

  // Dynamically compute floor options based on active (unassigned) requests
  const activeFloors = Array.from(
    new Set(unassignedRequests.map((r) => r.floor)),
  ).sort((a, b) => {
    const numA = parseInt(a.replace(/\D/g, "")) || 0;
    const numB = parseInt(b.replace(/\D/g, "")) || 0;
    return numA - numB;
  });
  const floors = ["All", ...activeFloors];

  useEffect(() => {
    if (selectedFloor !== "All" && !activeFloors.includes(selectedFloor)) {
      setSelectedFloor("All");
    }
  }, [selectedFloor, activeFloors.join(",")]);

  const hasActiveFilters =
    filters.priority.length > 0 ||
    filters.status.length > 0 ||
    filters.type.length > 0 ||
    filters.waitingTime !== null;

  // Base requests context:
  // If status is filtered, we look at all requests. If not, only unassigned.
  const baseRequests =
    filters.status.length > 0 ? requests : unassignedRequests;

  // Filter by complex filters and floor
  const filteredRequests = baseRequests.filter((r) => {
    // Floor filter
    if (selectedFloor !== "All" && r.floor !== selectedFloor) return false;

    // Status filter
    if (filters.status.length > 0) {
      const isWaitingType =
        r.type === "Pickups" || r.type === "In-room Activity";
      const match = filters.status.some((s) => {
        if (s === "Waiting")
          return r.status === "unassigned" && isWaitingType;
        if (s === "Ready")
          return (
            r.status === "unassigned" && !isWaitingType && r.elapsedSeconds >= 90
          );
        if (s === "Preparing")
          return (
            r.status === "unassigned" && !isWaitingType && r.elapsedSeconds < 90
          );
        if (s === "Assigned")
          return r.status === "assigned" || r.status === "trip-building";
        if (s === "Delivered") return r.status === "completed";
        return false;
      });
      if (!match) return false;
    }

    // Priority filter
    if (filters.priority.length > 0) {
      const timeRemaining = getMaxTimeForRequest(r.type) - r.elapsedSeconds;
      const match = filters.priority.some((p) => {
        if (p === "Critical") return r.isCritical || timeRemaining <= 300;
        if (p === "High")
          return !r.isCritical && timeRemaining > 300 && timeRemaining <= 600;
        if (p === "Normal") return !r.isCritical && timeRemaining > 600;
        return false;
      });
      if (!match) return false;
    }

    // Type filter
    if (filters.type.length > 0) {
      if (!filters.type.includes(r.type)) return false;
    }

    // Waiting Time filter
    if (filters.waitingTime) {
      const elap = r.elapsedSeconds;
      let wMatch = false;
      if (filters.waitingTime === "Under 5 minutes") wMatch = elap < 300;
      else if (filters.waitingTime === "5–10 minutes")
        wMatch = elap >= 300 && elap <= 600;
      else if (filters.waitingTime === "10–20 minutes")
        wMatch = elap > 600 && elap <= 1200;
      else if (filters.waitingTime === "More than 20 minutes")
        wMatch = elap > 1200;
      if (!wMatch) return false;
    }

    return true;
  });

  // Sort filtered requests
  const sortedRequests = [...filteredRequests].sort((a, b) => {
    if (sortOrder === "room") {
      return a.room.localeCompare(b.room);
    } else {
      // Sort by time remaining (least time remaining first)
      const timeRemainingA = getMaxTimeForRequest(a.type) - a.elapsedSeconds;
      const timeRemainingB = getMaxTimeForRequest(b.type) - b.elapsedSeconds;
      return timeRemainingA - timeRemainingB;
    }
  });

  // Format time remaining as MM:SS (or -MM:SS if negative)
  const formatTime = (totalSeconds: number) => {
    const isNegative = totalSeconds < 0;
    const absSeconds = Math.abs(totalSeconds);
    const mins = Math.floor(absSeconds / 60);
    const secs = absSeconds % 60;
    const formatted = `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    return isNegative ? `-${formatted}` : formatted;
  };

  const togglePendingFilterArray = (key: keyof FilterState, value: string) => {
    setPendingFilters((prev) => {
      const arr = prev[key] as string[];
      if (arr.includes(value)) {
        return { ...prev, [key]: arr.filter((v) => v !== value) };
      } else {
        return { ...prev, [key]: [...arr, value] };
      }
    });
  };

  const setPendingFilterValue = (
    key: keyof FilterState,
    value: string | null,
  ) => {
    setPendingFilters((prev) => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => {
    setFilters(pendingFilters);
    setShowFilters(false);
  };

  const resetFilters = () => {
    setPendingFilters(initialFilterState);
    setFilters(initialFilterState);
    setShowFilters(false);
  };

  const toggleCriticalFilter = () => {
    setFilters((prev) => {
      const isActive = prev.priority.includes("Critical");
      const next = {
        ...prev,
        priority: isActive
          ? prev.priority.filter((p) => p !== "Critical")
          : [...prev.priority, "Critical"],
      };
      setPendingFilters(next); // keep pending in sync
      return next;
    });
  };

  const removeFilterChip = (key: keyof FilterState, value: string) => {
    setFilters((prev) => {
      const newState = { ...prev };
      if (key === "waitingTime") {
        newState.waitingTime = null;
      } else {
        newState[key] = (newState[key] as string[]).filter((v) => v !== value);
      }
      setPendingFilters(newState); // Keep pending in sync
      return newState;
    });
  };

  return (
    <div
      className="flex h-full min-h-0 flex-col rounded-card transition-colors duration-250"
      id="requests-column"
    >
      {/* ── ZONE 1: Top Bar — title, sort, filters, primary CTA ── */}
      <div
        className="shrink-0 flex items-center justify-between gap-4 rounded-t-card border-b border-m3-outline-variant/30 px-6 py-4 relative"
        id="requests-toolbar"
      >
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="font-display text-[22px] font-bold text-m3-on-surface tracking-tight">
            Requests
          </h2>
          <span className="font-mono text-[11px] font-bold text-m3-on-surface-variant tabular-nums shrink-0">
            {sortedRequests.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* View mode segmented control */}
          <div
            className="flex items-center gap-0.5 rounded-full border border-m3-outline-variant/30 bg-m3-surface-container p-0.5"
            role="group"
            aria-label="Request view mode"
          >
            {(
              [
                { mode: "grid" as const, icon: "apps" as IconName, label: "Grid view" },
                { mode: "list" as const, icon: "list" as IconName, label: "List view" },
              ]
            ).map(({ mode, icon, label }) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                aria-pressed={viewMode === mode}
                title={label}
                aria-label={label}
                className={`flex h-9 w-9 items-center justify-center rounded-full transition-all cursor-pointer ${
                  viewMode === mode
                    ? "bg-m3-primary-container text-m3-on-primary-container shadow-xs"
                    : "text-m3-on-surface-variant hover:text-m3-on-surface"
                }`}
              >
                <Icon name={icon} size={ICON.sm} />
              </button>
            ))}
          </div>

          {/* Sorter toggles */}
          <button
            onClick={() => setSortOrder(sortOrder === "time" ? "room" : "time")}
            className="state-overlay flex h-9 w-9 items-center justify-center rounded-full border border-m3-outline-variant/30 bg-m3-surface-container text-m3-on-surface-variant hover:text-m3-on-surface transition-all cursor-pointer"
            title={`Sorting by ${sortOrder}. Click to change.`}
            aria-label={`Sort requests. Currently sorting by ${sortOrder}.`}
          >
            <Icon name="sort-alt" size={ICON.sm} />
          </button>

          {/* Filter dropdown */}
          <div className="relative z-50">
            <button
              onClick={() => {
                if (!showFilters) setPendingFilters(filters);
                setShowFilters(!showFilters);
              }}
              className={`state-overlay flex h-9 w-9 items-center justify-center rounded-full border transition-all cursor-pointer ${
                showFilters || hasActiveFilters
                  ? "bg-m3-primary-container text-m3-on-primary-container border-m3-primary/30 shadow-xs"
                  : "border-m3-outline-variant/30 bg-m3-surface-container text-m3-on-surface-variant hover:text-m3-on-surface"
              }`}
              title="Toggle Filters"
              aria-label="Toggle Filters Menu"
              aria-expanded={showFilters}
            >
              <Icon name="filter" size={ICON.sm} />
            </button>
            {hasActiveFilters && (
              <span className="absolute top-0 right-0 h-3 w-3 rounded-full bg-m3-primary border-2 border-m3-surface-container z-10"></span>
            )}

            {/* Enterprise Multi-Filter Dropdown Menu */}
            {showFilters && (
              <div
                ref={panelRef}
                className="absolute right-0 top-full mt-2 w-[340px] bg-m3-surface-container-highest border border-m3-outline-variant/30 rounded-card-sm shadow-xl flex flex-col overflow-hidden animate-fade-in focus:outline-none"
                tabIndex={-1}
              >
                <div className="p-4 max-h-[60vh] overflow-y-auto flex flex-col gap-6">
                  {/* Priority */}
                  <div>
                    <h3 className="font-sans text-[13px] font-bold text-m3-on-surface mb-3 tracking-wide">
                      Priority
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {["Critical", "Normal"].map((p) => (
                        <label
                          key={p}
                          className="flex items-center gap-2 cursor-pointer group"
                        >
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-m3-outline-variant/50 text-m3-primary focus:ring-m3-primary/30 transition-all cursor-pointer accent-m3-primary"
                            checked={pendingFilters.priority.includes(p)}
                            onChange={() =>
                              togglePendingFilterArray("priority", p)
                            }
                          />
                          <span className="font-sans text-sm font-medium text-m3-on-surface-variant group-hover:text-m3-on-surface transition-colors truncate">
                            {p}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Status */}
                  <div>
                    <h3 className="font-sans text-[13px] font-bold text-m3-on-surface mb-3 tracking-wide">
                      Status
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {["Preparing", "Ready", "Waiting"].map((s) => (
                        <label
                          key={s}
                          className="flex items-center gap-2 cursor-pointer group"
                        >
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-m3-outline-variant/50 text-m3-primary focus:ring-m3-primary/30 transition-all cursor-pointer accent-m3-primary"
                            checked={pendingFilters.status.includes(s)}
                            onChange={() =>
                              togglePendingFilterArray("status", s)
                            }
                          />
                          <span className="font-sans text-sm font-medium text-m3-on-surface-variant group-hover:text-m3-on-surface transition-colors truncate">
                            {s}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Request Type */}
                  <div>
                    <h3 className="font-sans text-[13px] font-bold text-m3-on-surface mb-3 tracking-wide">
                      Request Type
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        "Food & Drinks",
                        "Supplies",
                        "In-room Activity",
                        "Pickups",
                      ].map((t) => (
                        <label
                          key={t}
                          className="flex items-center gap-2 cursor-pointer group"
                        >
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-m3-outline-variant/50 text-m3-primary focus:ring-m3-primary/30 transition-all cursor-pointer shrink-0 accent-m3-primary"
                            checked={pendingFilters.type.includes(t)}
                            onChange={() => togglePendingFilterArray("type", t)}
                          />
                          <span className="font-sans text-sm font-medium text-m3-on-surface-variant group-hover:text-m3-on-surface transition-colors truncate">
                            {t}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Waiting Time */}
                  <div>
                    <h3 className="font-sans text-[13px] font-bold text-m3-on-surface mb-3 tracking-wide">
                      Waiting Time
                    </h3>
                    <div className="flex flex-col gap-3">
                      {[
                        "Under 5 minutes",
                        "5–10 minutes",
                        "10–20 minutes",
                        "More than 20 minutes",
                      ].map((wt) => (
                        <label
                          key={wt}
                          className="flex items-center gap-3 cursor-pointer group"
                        >
                          <input
                            type="radio"
                            name="waitingTime"
                            className="h-4 w-4 border-m3-outline-variant/50 text-m3-primary focus:ring-m3-primary/30 transition-all cursor-pointer accent-m3-primary"
                            checked={pendingFilters.waitingTime === wt}
                            onChange={() =>
                              setPendingFilterValue("waitingTime", wt)
                            }
                          />
                          <span className="font-sans text-sm font-medium text-m3-on-surface-variant group-hover:text-m3-on-surface transition-colors">
                            {wt}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="p-4 border-t border-m3-outline-variant/30 bg-m3-surface-container flex items-center justify-between rounded-b-card-sm shrink-0">
                  <span className="text-xs font-medium text-m3-on-surface-variant">
                    Showing {sortedRequests.length} of {baseRequests.length}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={resetFilters}
                      className="text-sm font-bold text-m3-primary px-3 py-2 hover:bg-m3-primary/10 rounded-full transition-colors"
                    >
                      Reset
                    </button>
                    <button
                      onClick={applyFilters}
                      className="text-sm font-bold bg-m3-primary text-m3-on-primary px-4 py-2 rounded-full hover:bg-m3-primary/90 shadow-xs transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={onAddRequestClick}
            className="state-overlay flex h-9 items-center gap-2 rounded-full bg-m3-primary px-4 text-xs font-black text-m3-on-primary shadow-xs hover:shadow-md transition-all cursor-pointer"
            id="btn-new-request"
            aria-label="Create Request"
          >
            <Icon name="plus" size={ICON.sm} />
            <span>Request</span>
          </button>
        </div>
      </div>

      {/* ── ZONE 2: Overview — headline counts ── */}
      <div
        className="shrink-0 border-b border-m3-outline-variant/30 px-6 py-4"
        id="requests-overview"
      >
        <div className="grid grid-cols-3 gap-3">
          {[
            {
              id: "stat-active-requests",
              label: "Active",
              value: totalIncoming,
              icon: "bolt" as IconName,
              tint: "bg-m3-primary-container text-m3-primary",
              pulse: false,
            },
            {
              id: "stat-active-critical-requests",
              label: "Critical",
              value: criticalAlerts,
              icon: "exclamation" as IconName,
              tint: "bg-red-50 dark:bg-red-950/40 text-red-500",
              pulse: criticalAlerts > 0,
            },
            {
              id: "stat-guest-reported",
              label: "Guest Reported",
              value: 1,
              icon: "shield-exclamation" as IconName,
              tint: "bg-amber-50 dark:bg-amber-950/40 text-amber-500",
              pulse: false,
            },
          ].map(({ id, label, value, icon, tint, pulse }) => {
            const isCriticalCard = id === "stat-active-critical-requests";
            const isCriticalActive =
              isCriticalCard && filters.priority.includes("Critical");
            return (
            <div
              key={id}
              id={id}
              onClick={isCriticalCard ? toggleCriticalFilter : undefined}
              role={isCriticalCard ? "button" : undefined}
              tabIndex={isCriticalCard ? 0 : undefined}
              aria-pressed={isCriticalCard ? isCriticalActive : undefined}
              onKeyDown={
                isCriticalCard
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleCriticalFilter();
                      }
                    }
                  : undefined
              }
              className={`rounded-card-sm border p-3 shadow-sm transition-all hover:shadow-md ${
                isCriticalCard ? "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-m3-primary/40" : ""
              } ${
                isCriticalActive
                  ? "bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 ring-1 ring-red-300 dark:ring-red-800"
                  : "bg-m3-surface-container-low border-m3-outline-variant/60"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-display text-[28px] font-bold leading-none text-m3-on-surface tabular-nums">
                  {value}
                </span>
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${tint}`}
                  aria-hidden="true"
                >
                  <Icon
                    name={icon}
                    size={ICON.xs}
                    className={pulse ? "animate-pulse" : ""}
                  />
                </span>
              </div>
              <p className="font-sans text-[11px] font-semibold text-m3-on-surface-variant truncate">
                {label}
              </p>
            </div>
            );
          })}
        </div>
      </div>

      {/* ── ZONE 3: Queue — floor sort + unassigned request list ── */}
      <div
        className="flex-1 min-h-0 flex flex-col px-6 pt-4 pb-4"
        id="requests-queue"
      >
        {/* Queue header: label + floor sort chips */}
        <div className="shrink-0 mb-3 flex items-center justify-between gap-3">
          <div
            className="flex flex-nowrap gap-1 select-none rounded-full bg-m3-surface-container-high p-1 overflow-x-auto"
            id="floor-filters"
            role="group"
            aria-label="Floor Filters"
          >
            {floors.map((floor) => (
              <button
                key={floor}
                onClick={() => setSelectedFloor(floor)}
                aria-pressed={selectedFloor === floor}
                className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-bold tracking-wide transition-all cursor-pointer ${
                  selectedFloor === floor
                    ? "bg-m3-primary text-m3-on-primary shadow-sm"
                    : "text-m3-on-surface-variant hover:text-m3-on-surface"
                }`}
              >
                {floor === "All" ? "All Floors" : floor}
              </button>
            ))}
          </div>
        </div>

      {/* Active Filter Chips */}
      {hasActiveFilters && (
        <div className="shrink-0 mb-3 flex flex-wrap items-center gap-2">
          {filters.priority.map((p) => (
            <div
              key={`p-${p}`}
              className="flex items-center gap-1 bg-m3-surface-container-high border border-m3-outline-variant/50 rounded-chip px-3 py-1"
            >
              <span className="font-sans text-[11px] font-semibold text-m3-on-surface">
                {p}
              </span>
              <button
                onClick={() => removeFilterChip("priority", p)}
                className="text-m3-on-surface-variant hover:text-m3-error transition-colors"
              >
                <Icon name="cross-small" size={ICON.xs} />
              </button>
            </div>
          ))}
          {filters.status.map((s) => (
            <div
              key={`s-${s}`}
              className="flex items-center gap-1 bg-m3-surface-container-high border border-m3-outline-variant/50 rounded-chip px-3 py-1"
            >
              <span className="font-sans text-[11px] font-semibold text-m3-on-surface">
                {s}
              </span>
              <button
                onClick={() => removeFilterChip("status", s)}
                className="text-m3-on-surface-variant hover:text-m3-error transition-colors"
              >
                <Icon name="cross-small" size={ICON.xs} />
              </button>
            </div>
          ))}
          {filters.type.map((t) => (
            <div
              key={`t-${t}`}
              className="flex items-center gap-1 bg-m3-surface-container-high border border-m3-outline-variant/50 rounded-chip px-3 py-1"
            >
              <span className="font-sans text-[11px] font-semibold text-m3-on-surface">
                {t}
              </span>
              <button
                onClick={() => removeFilterChip("type", t)}
                className="text-m3-on-surface-variant hover:text-m3-error transition-colors"
              >
                <Icon name="cross-small" size={ICON.xs} />
              </button>
            </div>
          ))}
          {filters.waitingTime && (
            <div className="flex items-center gap-1 bg-m3-surface-container-high border border-m3-outline-variant/50 rounded-chip px-3 py-1">
              <span className="font-sans text-[11px] font-semibold text-m3-on-surface">
                {filters.waitingTime}
              </span>
              <button
                onClick={() =>
                  removeFilterChip("waitingTime", filters.waitingTime as string)
                }
                className="text-m3-on-surface-variant hover:text-m3-error transition-colors"
              >
                <Icon name="cross-small" size={ICON.xs} />
              </button>
            </div>
          )}
          <button
            onClick={() => {
              setFilters(initialFilterState);
              setPendingFilters(initialFilterState);
            }}
            className="text-[11px] font-bold text-m3-primary hover:bg-m3-primary/10 px-2 py-1 rounded-chip transition-colors ml-1"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Request Scrollable Area */}
      <div
        className={`flex-1 min-h-0 overflow-y-auto pr-1 ${
          viewMode === "grid"
            ? "grid grid-cols-2 gap-3 content-start"
            : "flex flex-col gap-2"
        }`}
        id="requests-list"
        data-view={viewMode}
      >
        {sortedRequests.length === 0 ? (
          <div className="col-span-2 flex flex-col items-center justify-center py-12 text-center border border-dashed border-m3-outline-variant/50 rounded-card-sm bg-m3-surface-container/50 p-4">
            <Icon
              name="filter"
              size={ICON.empty}
              className="text-m3-on-surface-variant mb-2"
            />
            <p className="font-sans text-xs font-semibold text-m3-on-surface">
              No active requests
            </p>
            <p className="font-sans text-xs text-m3-on-surface-variant mt-1 leading-normal">
              Select another filter or add a new guest request to begin
              dispatching.
            </p>
          </div>
        ) : (
          sortedRequests.map((req) => {
            const maxTime = getMaxTimeForRequest(req.type);
            const timeRemaining = maxTime - req.elapsedSeconds;
            const isWaitingStatus = req.type === "Pickups" || req.type === "In-room Activity";
            const isPreparing = !isWaitingStatus && req.elapsedSeconds < 90;

            let statusLabel = "";
            let statusBadgeClass = "";

            if (isWaitingStatus) {
              statusLabel = "WAITING";
              statusBadgeClass =
                "bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300";
            } else {
              statusLabel = isPreparing ? "PREPARING" : "READY";
              statusBadgeClass = isPreparing
                ? "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"
                : "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300";
            }

            // Ring progress + color for the circular countdown indicator
            const ringProgress = Math.max(
              0,
              Math.min(1, timeRemaining / maxTime),
            );
            const ringHex =
              req.isCritical || timeRemaining <= 300
                ? "#EF4444"
                : timeRemaining <= 600
                  ? "#F59E0B"
                  : "#10B981";
            const category = categoryStyle(req.type);

            const statusText =
              req.status === "unassigned"
                ? statusLabel
                : req.status === "completed"
                  ? "DELIVERED"
                  : "ASSIGNED";

            // Shared behaviour across both view modes
            const sharedProps = {
              onClick: () => onRequestClick(req),
              draggable: !isPreparing && req.status === "unassigned",
              onDragStart: (e: React.DragEvent) => {
                if (isPreparing || req.status !== "unassigned") {
                  e.preventDefault();
                  return;
                }
                e.dataTransfer.setData("text/plain", req.id);
                e.dataTransfer.effectAllowed = "move";
              },
              title: isPreparing
                ? "Request is still preparing"
                : req.status !== "unassigned"
                  ? "Request is already processed"
                  : "Drag and drop onto a Trip card in the Trip Building column",
            };

            const surfaceClass = req.isCritical
              ? "bg-red-50 dark:bg-red-950/30 border-red-200/70 dark:border-red-800/40 rounded-lg"
              : "bg-m3-surface-container-low border-m3-outline-variant/70 rounded-lg";

            const interactionClass = isPreparing
              ? "cursor-not-allowed opacity-80"
              : req.status !== "unassigned"
                ? "opacity-60 cursor-default"
                : "cursor-grab active:cursor-grabbing";

            // ── LIST VIEW: single dense row ──
            if (viewMode === "list") {
              return (
                <div
                  key={req.id}
                  {...sharedProps}
                  className={`group relative flex items-center gap-3 px-3 py-2.5 border transition-all ${surfaceClass} ${interactionClass}`}
                >
                  {/* Category icon tile */}
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-input ${category.tint}`}
                  >
                    <Icon name={category.icon} size={ICON.md} />
                  </div>

                  {/* Room + category stack */}
                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-display text-sm font-bold tracking-tight leading-tight truncate ${
                        req.isCritical
                          ? "text-red-700 dark:text-red-300"
                          : "text-m3-on-surface"
                      }`}
                    >
{req.room}
                    </p>
                    <p
                      className={`font-sans text-xs font-medium leading-tight truncate ${
                        req.isCritical
                          ? "text-red-600 dark:text-red-400"
                          : "text-m3-on-surface-variant"
                      }`}
                    >
                      {req.type}
                    </p>
                  </div>

                  {/* Circular countdown ring */}
                  <div
                    className="relative h-11 w-11 shrink-0 rounded-full"
                    style={{
                      background: `conic-gradient(${ringHex} ${ringProgress * 100}%, var(--md-sys-color-ring-track) 0)`,
                    }}
                  >
                    <div className="absolute inset-[3px] flex items-center justify-center rounded-full bg-m3-surface">
                      <span className="font-mono text-[10px] font-bold text-m3-on-surface tabular-nums">
                        {formatTime(timeRemaining)}
                      </span>
                    </div>
                  </div>

                  {/* Status pill */}
                  <div
                    className={`rounded-chip px-2.5 py-1.5 text-[10px] font-mono font-bold tracking-wide uppercase select-none whitespace-nowrap shrink-0 ${
                      req.isCritical ? "bg-rose-600 text-white" : statusBadgeClass
                    }`}
                  >
                    {statusText}
                  </div>
                </div>
              );
            }

            // ── GRID VIEW: stacked card ──
            const iconTint = req.isCritical
              ? "bg-rose-100 text-rose-500 dark:bg-rose-400/15 dark:text-rose-300"
              : category.tint;

            return (
              <div
                key={req.id}
                {...sharedProps}
                className={`group relative flex flex-col p-4 border transition-all ${surfaceClass} ${interactionClass}`}
              >
                {/* Top Row: icon tile + room/category stack + ring */}
                <div className="flex items-start justify-between w-full gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-input ${iconTint}`}
                    >
                      {req.isCritical ? (
                        <Icon name="sparkles" size={ICON.md} />
                      ) : (
                        <Icon name={category.icon} size={ICON.md} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`font-display text-base font-black tracking-tight leading-tight truncate ${
                          req.isCritical
                            ? "text-red-700 dark:text-red-300"
                            : "text-m3-on-surface"
                        }`}
                      >
  {req.room}
                      </p>
                      <p
                        className={`font-sans text-xs font-medium leading-tight truncate ${
                          req.isCritical
                            ? "text-red-600 dark:text-red-400"
                            : "text-m3-on-surface-variant"
                        }`}
                      >
                        {req.type}
                      </p>
                    </div>
                  </div>

                  <div
                    className="relative h-11 w-11 shrink-0 rounded-full"
                    style={{
                      background: `conic-gradient(${ringHex} ${ringProgress * 100}%, var(--md-sys-color-ring-track) 0)`,
                    }}
                  >
                    <div className="absolute inset-[3px] flex items-center justify-center rounded-full bg-m3-surface">
                      <span
                        className={`font-mono text-[10px] font-bold tabular-nums ${
                          req.isCritical ? "text-rose-600" : "text-m3-on-surface"
                        }`}
                      >
                        {formatTime(timeRemaining)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div
                  className={`my-3 h-px w-full ${
                    req.isCritical
                      ? "bg-red-200/70 dark:bg-red-800/40"
                      : "bg-m3-outline-variant/40"
                  }`}
                />

                {/* Bottom Row: status pill + view-details chevron */}
                <div className="flex items-center justify-between w-full gap-2">
                  <div
                    className={`rounded-chip px-2.5 py-1.5 text-[10px] font-mono font-bold tracking-wide uppercase select-none whitespace-nowrap ${
                      req.isCritical ? "bg-rose-500 text-white" : statusBadgeClass
                    }`}
                  >
                    {statusText}
                  </div>

                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      req.isCritical
                        ? "border-red-200/70 bg-white/70 text-rose-500 group-hover:bg-white dark:border-red-800/40 dark:bg-white/10 dark:text-rose-300 dark:group-hover:bg-white/15"
                        : "border-m3-outline-variant/40 bg-m3-surface text-m3-on-surface-variant group-hover:text-m3-on-surface"
                    }`}
                  >
                    <Icon name="angle-right" size={ICON.sm} />
                  </div>
                </div>
              </div>
            );
          })
        )}
        </div>
      </div>
    </div>
  );
}