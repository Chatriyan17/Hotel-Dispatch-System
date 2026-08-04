import React from "react";
import { GuestRequest } from "../types";
import { Icon, ICON, categoryStyle } from "../icons";

interface RequestDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: GuestRequest | null;
}

export default function RequestDetailsModal({
  isOpen,
  onClose,
  request,
}: RequestDetailsModalProps) {
  if (!isOpen || !request) return null;

  // Derive status. Each pairing carries a dark variant — the 50/600 ramp is
  // light-only and washes out to near-invisible on a dark surface.
  const STATUS_TONE = {
    info: "text-blue-600 bg-blue-50 dark:bg-blue-400/15 dark:text-blue-300",
    warn: "text-amber-600 bg-amber-50 dark:bg-amber-400/15 dark:text-amber-300",
    ok: "text-emerald-600 bg-emerald-50 dark:bg-emerald-400/15 dark:text-emerald-300",
    muted: "text-gray-600 bg-gray-50 dark:bg-gray-400/15 dark:text-gray-300",
  };

  const getStatusDisplay = () => {
    switch (request.status) {
      case "unassigned":
        if (request.type === "Pickups") {
          return { label: "Waiting", color: STATUS_TONE.info };
        }
        return request.elapsedSeconds < 90
          ? { label: "Preparing", color: STATUS_TONE.warn }
          : { label: "Ready", color: STATUS_TONE.ok };
      case "trip-building":
        return { label: "Ready / Assigning", color: STATUS_TONE.info };
      case "assigned":
        return { label: "On the way", color: STATUS_TONE.ok };
      case "completed":
        return { label: "Delivered", color: STATUS_TONE.muted };
      default:
        return { label: "Pending", color: STATUS_TONE.muted };
    }
  };

  const statusInfo = getStatusDisplay();
  const categoryIcon = categoryStyle(request.type).icon;
  const formatTimeStr = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full max-w-md bg-m3-surface rounded-card shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4">
          <h2 className="font-display text-2xl font-bold text-m3-on-surface">
            Request Details
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-m3-surface-container-highest transition-colors text-m3-on-surface-variant cursor-pointer"
          >
            <Icon name="cross" size={ICON.lg} />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 pb-8 space-y-6 overflow-y-auto">
          {/* Top Info row */}
          <div className="flex items-center gap-4">
            <div className="flex-1 bg-m3-surface-container p-4 rounded-card-sm flex flex-col gap-1">
              <div className="flex items-center gap-2 text-m3-on-surface-variant">
                <Icon name="marker" size={ICON.sm} />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Room
                </span>
              </div>
              <span className="font-display text-3xl font-black text-m3-on-surface">
                {request.room}
              </span>
            </div>

            <div className="flex-1 bg-m3-surface-container p-4 rounded-card-sm flex flex-col gap-1">
              <div className="flex items-center gap-2 text-m3-on-surface-variant">
                <Icon name="clock" size={ICON.sm} />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Timer
                </span>
              </div>
              <span
                className={`font-mono text-2xl font-bold tracking-tight ${request.isCritical ? "text-red-500" : "text-m3-on-surface"}`}
              >
                {formatTimeStr(request.elapsedSeconds)}
              </span>
            </div>
          </div>

          {/* Category & Status */}
          <div className="bg-m3-surface-container p-5 rounded-lg space-y-4">
            <div className="flex justify-between items-center pb-4 border-b border-m3-outline-variant/30">
              <div className="flex items-center gap-2">
                <Icon
                  name={categoryIcon}
                  size={ICON.md}
                  className="text-m3-on-surface-variant"
                />
                <span className="text-sm font-bold text-m3-on-surface-variant uppercase tracking-wider">
                  Category
                </span>
              </div>
              <span className="font-display text-base font-bold text-m3-on-surface bg-m3-surface-container-high px-3 py-1 rounded-chip">
                {request.type}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Icon
                  name="info"
                  size={ICON.md}
                  className="text-m3-on-surface-variant"
                />
                <span className="text-sm font-bold text-m3-on-surface-variant uppercase tracking-wider">
                  Status
                </span>
              </div>
              <span
                className={`font-sans text-sm font-bold px-3 py-1.5 rounded-chip ${statusInfo.color}`}
              >
                {statusInfo.label}
              </span>
            </div>
          </div>

          {/* Order Details */}
          <div className="bg-m3-surface-container p-5 rounded-lg space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-bold text-m3-on-surface-variant uppercase tracking-wider">
                Order Items
              </span>
            </div>

            {request.details && request.details.length > 0 ? (
              <ul className="space-y-2">
                {request.details.map((detail, idx) => (
                  <li
                    key={idx}
                    className="flex justify-between items-center p-3 bg-m3-surface rounded-card-sm border border-m3-outline-variant/30"
                  >
                    <span className="font-sans font-semibold text-sm text-m3-on-surface">
                      {detail}
                    </span>
                    <span className="font-mono text-xs font-bold text-m3-primary bg-m3-primary/10 px-2.5 py-1 rounded-chip">
                      1x
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4 bg-m3-surface rounded-card-sm border border-m3-outline-variant/30 text-center text-sm font-semibold text-m3-on-surface-variant italic">
                Standard {request.type} delivery
              </div>
            )}
          </div>

          {request.isCritical && (
            <div className="flex items-start gap-3 p-4 rounded-card-sm bg-red-50 border border-red-200 dark:bg-red-500/10 dark:border-red-500/30">
              <Icon
                name="triangle-warning"
                className="text-red-500 shrink-0 mt-0.5"
                size={ICON.md}
              />
              <div>
                <h4 className="font-bold text-sm text-red-700">
                  Critical Priority
                </h4>
                <p className="text-xs text-red-600 mt-1">
                  This request has been escalated and requires immediate
                  attention.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}