import React from "react";
import { Server, ProximityRequest, GuestRequest, Trip } from "../types";
import { Icon, ICON, categoryStyle } from "../icons";

interface ServersColumnProps {
  servers: Server[];
  proximityRequests: ProximityRequest[];
  requests: GuestRequest[];
  trips: Trip[];
  onAcceptProximity: (proxId: string) => void;
  onRejectProximity: (proxId: string) => void;
  onFinishServerTrip: (serverId: string) => void;
}

export default function ServersColumn({
  servers,
  proximityRequests,
  requests,
  trips,
  onAcceptProximity,
  onRejectProximity,
  onFinishServerTrip,
}: ServersColumnProps) {
  // Helper to determine status badge classes
  const getStatusBadgeClass = (status: Server["status"]) => {
    switch (status) {
      case "FREE":
        // Light values are the exact Figma spec; dark lifts the text off the
        // translucent green, which #007a55 cannot clear on a dark surface.
        return "bg-[rgba(0,188,125,0.2)] text-[#007a55] border border-[rgba(0,188,125,0.3)] dark:text-emerald-300";
      case "ON TRIP":
        return "bg-m3-primary text-m3-on-primary border border-m3-primary/20 shadow-xs";
      case "IN ROOM":
        return "bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30";
      default:
        return "bg-m3-surface-container-high text-m3-on-surface-variant border border-m3-outline-variant/30";
    }
  };

  return (
    <div
      className="flex min-h-0 flex-col pl-2 sm:pl-3 lg:pl-4 pr-2 sm:pr-3 lg:pr-7 pt-3 sm:pt-4 lg:pt-5 pb-3 sm:pb-4 lg:pb-4 bg-transparent transition-colors duration-250"
      id="servers-column"
    >
      {/* Column Title */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="type-display-1 text-m3-on-surface">
          Servers
        </h2>
      </div>

      {/* Servers list */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-3" id="servers-list">
        {servers.map((srv) => {
          // Check if this server has proximity requests assigned
          const serverProxs = proximityRequests.filter(
            (pr) => pr.serverId === srv.id && pr.status === "pending",
          );
          const hasProximity = serverProxs.length > 0;

          return (
            <div
              key={srv.id}
              className={`rounded-card-sm bg-m3-surface px-2 sm:px-3 py-2 transition-all duration-250 ${
                hasProximity
                  ? "border-2 border-m3-primary shadow-sm"
                  : "border border-m3-outline-variant/30 shadow-xs hover:bg-m3-surface-container-high hover:shadow-sm"
              }`}
              id={`server-card-${srv.id}`}
            >
              {/* Server Main Info Row */}
              <div className="flex items-center gap-3 w-full">
                {/* Leading Avatar */}
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs select-none overflow-hidden ${hasProximity ? "bg-m3-primary text-m3-on-primary ring-2 ring-m3-primary ring-offset-2 ring-offset-m3-surface" : "bg-m3-surface-container-highest border border-m3-outline-variant/50 text-m3-on-surface-variant"}`}
                >
                  {srv.profilePhoto ? (
                    <img
                      src={srv.profilePhoto}
                      alt={srv.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Icon
                      name="user"
                      size={ICON.sm}
                      className={
                        hasProximity
                          ? "text-m3-on-primary"
                          : "text-m3-on-surface-variant"
                      }
                    />
                  )}
                </div>

                {/* Info Container */}
                <div className="flex-1 flex justify-between items-center">
                  {/* Left Column: Name & Details */}
                  <div className="flex flex-col justify-center">
                    <h3 className="type-heading text-m3-on-surface">
                      {srv.name}
                    </h3>
                    {srv.status === "ON TRIP" && srv.floorLabel && (
                      <p className="type-body-sm text-m3-on-surface-variant mt-1">
                        {srv.floorLabel} &bull; {srv.stopsCount} stops
                      </p>
                    )}
                  </div>

                  {/* Right Column: Status & Timer */}
                  <div className="flex flex-col items-end justify-center">
                    <span
                      className={`type-label px-2 py-1 rounded-[10px] ${getStatusBadgeClass(srv.status)}`}
                    >
                      {srv.status === "FREE" ? "FREE" : "ON TRIP"}
                    </span>

                    {srv.status === "ON TRIP" &&
                      srv.minutesLeft !== undefined && (
                        <div className="flex items-center justify-end group leading-none mt-1">
                          <span className="font-mono text-[11px] font-semibold text-m3-on-surface-variant whitespace-nowrap">
                            ~{srv.minutesLeft} min left
                          </span>
                        </div>
                      )}
                  </div>
                </div>
              </div>

              {/* Active Trip Dropdown Box */}
              {srv.status === "ON TRIP" && srv.activeTripId && (
                <div className="mt-3 flex items-center justify-between rounded-button bg-m3-surface p-2.5 border border-m3-outline-variant/40 shadow-xs cursor-pointer hover:bg-m3-surface-container-high transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-m3-primary text-m3-on-primary shadow-xs group-hover:scale-105 transition-transform">
                      <Icon name="truck-side" size={ICON.xs} />
                    </div>
                    <span className="font-display text-xs font-semibold text-m3-on-surface">
                      Trip #
                      {srv.activeTripId.match(/\d+/)
                        ? parseInt(srv.activeTripId.match(/\d+/)![0], 10)
                        : Math.abs(
                            srv.activeTripId
                              .split("")
                              .reduce(
                                (a, b) => (a << 5) - a + b.charCodeAt(0),
                                0,
                              ) % 900,
                          ) + 100}
                    </span>
                  </div>
                  <Icon
                    name="angle-down"
                    size={ICON.sm}
                    className="text-m3-on-surface-variant group-hover:text-m3-on-surface transition-colors"
                  />
                </div>
              )}

              {/* Embedded Proximity Requests (if any) */}
              {serverProxs.length > 0 && (
                <div className="mt-3 flex flex-col gap-2">
                  {serverProxs.map((prox) => {
                    const category = categoryStyle(prox.type);
                    return (
                    <div
                      key={prox.id}
                      className="rounded-lg bg-m3-primary/5 border-2 border-m3-primary px-3 py-2 flex items-center justify-between gap-2"
                      id={`prox-request-${prox.id}`}
                    >
                      {/* Left: Category icon + Room Info */}
                      <div className="flex flex-1 min-w-0 items-center gap-2.5">
                        <div
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${category.tint}`}
                          aria-hidden="true"
                        >
                          <Icon name={category.icon} size={ICON.xs} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-sans text-xs font-bold text-m3-on-surface truncate">
                            Rm {prox.room}
                          </div>
                          <div className="font-sans text-[10px] text-m3-on-surface-variant truncate">
                            {prox.type}
                          </div>
                        </div>
                      </div>

                      {/* Right: Action Buttons (Icon Buttons) */}
                      <div className="flex gap-1 shrink-0">
                        {/* Decline Button - Red */}
                        <button
                          onClick={() => onRejectProximity(prox.id)}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors shadow-sm"
                          title="Decline"
                          aria-label="Decline proximity request"
                        >
                          <Icon name="cross-small" size={ICON.xs} />
                        </button>

                        {/* Accept Button - Green */}
                        <button
                          onClick={() => onAcceptProximity(prox.id)}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white hover:bg-emerald-600 transition-colors shadow-sm"
                          title="Accept"
                          aria-label="Accept proximity request"
                        >
                          <Icon name="check" size={ICON.xs} />
                        </button>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Flaticon UIcons is free for commercial use but requires a visible
            attribution link. Removing this needs a Flaticon Premium licence. */}
        <p className="mt-auto pt-4 text-center text-[10px] leading-none text-m3-on-surface-variant">
          Uicons by{" "}
          <a
            href="https://www.flaticon.com/uicons"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-m3-on-surface-variant"
          >
            Flaticon
          </a>
        </p>
      </div>
    </div>
  );
}