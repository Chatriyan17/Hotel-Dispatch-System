import React, { useState } from "react";
import { Trip, GuestRequest, Server, getMaxTimeForRequest } from "../types";
import { motion } from "motion/react";
import { Icon, ICON } from "../icons";

interface TripBuildingColumnProps {
  trips: Trip[];
  requests: GuestRequest[];
  servers: Server[];
  onStartNewTrip: () => void;
  onSuggestTrip: () => void;
  onRemoveRequestFromTrip: (tripId: string, reqId: string) => void;
  onAssignServer: (tripId: string, serverId: string | null) => void;
  onDispatchTrip: (tripId: string) => void;
  onDeleteTrip: (tripId: string) => void;
  onOptimizeTrip: (tripId: string) => void;
  onReorderTripRequests?: (
    tripId: string,
    startIndex: number,
    endIndex: number,
  ) => void;
  onAddToTrip: (reqId: string, specificTripId?: string | null) => void;
  onRequestClick: (req: GuestRequest) => void;
}

export default function TripBuildingColumn({
  trips,
  requests,
  servers,
  onStartNewTrip,
  onSuggestTrip,
  onRemoveRequestFromTrip,
  onAssignServer,
  onDispatchTrip,
  onDeleteTrip,
  onOptimizeTrip,
  onReorderTripRequests,
  onAddToTrip,
  onRequestClick,
}: TripBuildingColumnProps) {
  // Local state to track which trip has its "Assign Server" menu open
  const [openAssignTripId, setOpenAssignTripId] = useState<string | null>(null);
  const [openMenuTripId, setOpenMenuTripId] = useState<string | null>(null);

  // Drag and drop local indicators
  const [activeDragOverTripId, setActiveDragOverTripId] = useState<
    string | null
  >(null);
  const [isDragOverColumn, setIsDragOverColumn] = useState<boolean>(false);

  // Reorder tracking
  const [reorderDragState, setReorderDragState] = useState<{
    tripId: string;
    startIndex: number;
    overIndex: number;
  } | null>(null);

  // Get active requests map for easy lookup
  const requestMap = React.useMemo(() => {
    return new Map(requests.map((r) => [r.id, r]));
  }, [requests]);

  // Format wait/travel times cleanly
  const getTravelTimeLabel = (timeRemaining: number) => {
    const isNegative = timeRemaining < 0;
    const absSeconds = Math.abs(timeRemaining);
    const mins = Math.floor(absSeconds / 60);
    return isNegative ? `-${mins}m` : `${mins}m`;
  };

  // Helper to determine trip efficiency
  const getTripEfficiency = (tripRequests: GuestRequest[]) => {
    if (tripRequests.length === 0) return null;

    const criticalCount = tripRequests.filter((r) => r.isCritical).length;
    const normalCount = tripRequests.length - criticalCount;

    // High Efficiency: >= 3 requests, or a mix of critical and normal (efficient use of server time)
    if (tripRequests.length >= 3 || (criticalCount > 0 && normalCount > 0)) {
      return {
        label: "HIGH EFFICIENCY",
        shortLabel: "HIGH",
        color:
          "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
      };
    }
    // Medium Efficiency: 2 requests of same type
    if (tripRequests.length === 2) {
      return {
        label: "MED EFFICIENCY",
        shortLabel: "MED",
        color:
          "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
      };
    }
    // Low Efficiency: 1 request
    return {
      label: "LOW EFFICIENCY",
      shortLabel: "LOW",
      color:
        "bg-m3-surface-container-highest text-m3-on-surface-variant border-m3-outline-variant/40",
    };
  };

  // Helper to resolve request status colors for the left indicators in building cards
  const getRequestBarColor = (req: GuestRequest) => {
    const timeRemaining = getMaxTimeForRequest(req.type) - req.elapsedSeconds;
    if (req.isCritical || timeRemaining <= 300) {
      return "bg-red-500 text-red-500 dark:text-red-400";
    } else if (timeRemaining <= 600) {
      return "bg-amber-500 text-amber-600 dark:text-amber-400";
    } else {
      return "bg-emerald-500 text-emerald-600 dark:text-emerald-400";
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOverColumn(true);
      }}
      onDragLeave={() => {
        setIsDragOverColumn(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOverColumn(false);
        const reqId = e.dataTransfer.getData("text/plain");
        if (reqId) {
          onAddToTrip(reqId, null);
        }
      }}
      className={`flex h-full min-h-0 flex-col px-6 py-4 rounded-card border border-m3-outline-variant/30 shadow-sm transition-colors duration-250 ${
        isDragOverColumn
          ? "bg-m3-primary/5 border-m3-primary/30"
          : "bg-m3-surface"
      }`}
      id="trip-building-column"
    >
      {/* Column Title and Main CTA */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-[22px] font-bold text-m3-on-surface tracking-tight">
          Trips
        </h2>

        <div className="flex items-center gap-2">
          <button
            onClick={onSuggestTrip}
            className="state-overlay flex h-9 items-center gap-2 rounded-full bg-m3-secondary-container px-4 font-sans text-[11px] font-bold tracking-widest text-m3-on-secondary-container shadow-xs hover:shadow-md transition-all cursor-pointer border border-m3-outline-variant/30"
            id="btn-suggest-trip"
            aria-label="Suggest Trip"
            title="Auto-build a trip from critical requests"
          >
            <Icon name="sparkles" size={ICON.xs} />
            <span>Suggest</span>
          </button>

          <button
            onClick={onStartNewTrip}
            className="state-overlay flex h-9 items-center gap-2 rounded-full bg-m3-primary px-4 font-sans text-[11px] font-bold tracking-widest text-m3-on-primary shadow-xs hover:shadow-md transition-all cursor-pointer"
            id="btn-start-trip"
            aria-label="Start New Trip"
          >
            <Icon name="plus" size={ICON.sm} />
            <span>Trip</span>
          </button>
        </div>
      </div>

      {/* Trips list */}
      <div
        className="flex-1 overflow-y-auto px-1 pb-6 space-y-4"
        id="trips-list"
      >
        {trips.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-m3-outline-variant/50 rounded-card-sm bg-m3-surface-container/50 p-4">
            <Icon
              name="truck-side"
              size={ICON.empty}
              className="text-m3-on-surface-variant mb-2 animate-pulse"
            />
            <p className="font-sans text-xs font-semibold text-m3-on-surface">
              No active dispatch trips
            </p>
            <p className="font-sans text-xs text-m3-on-surface-variant mt-1 leading-normal">
              Click "Start New Trip" or drag request cards on the left and drop
              them here to begin compiling a delivery run.
            </p>
          </div>
        ) : (
          trips.map((trip) => {
            const assignedServer = servers.find((s) => s.id === trip.serverId);

            // Gather full requests details for this trip
            const tripRequests = trip.requestIds
              .map((id) => requestMap.get(id))
              .filter((r): r is GuestRequest => !!r);

            // Use the requests in the exact order they are stored
            const sortedTripRequests = tripRequests;

            // Check if the trip is already optimized
            const getPriority = (type: string) => {
              if (type === "Pickups") return 3;
              if (type === "In-room Activity") return 2;
              return 1;
            };

            const isOptimized = tripRequests.every((req, idx, arr) => {
              if (idx === 0) return true;
              const prev = arr[idx - 1];
              const pA = getPriority(prev.type);
              const pB = getPriority(req.type);
              if (pA !== pB) return pA < pB;
              return (
                prev.room.localeCompare(req.room, undefined, {
                  numeric: true,
                }) <= 0
              );
            });
            const isOptimizable = tripRequests.length > 1 && !isOptimized;

            return (
              <div
                key={trip.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setActiveDragOverTripId(trip.id);
                }}
                onDragLeave={() => {
                  setActiveDragOverTripId((prev) =>
                    prev === trip.id ? null : prev,
                  );
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setActiveDragOverTripId(null);
                  const reqId = e.dataTransfer.getData("text/plain");
                  if (reqId) {
                    onAddToTrip(reqId, trip.id);
                  }
                }}
                className={`relative rounded-lg px-4 py-3 border transition-all duration-250 ${
                  activeDragOverTripId === trip.id
                    ? "bg-m3-surface-container-high border-m3-primary ring-2 ring-m3-primary/20 shadow-sm"
                    : "bg-m3-surface-container border-m3-outline-variant/30 shadow-xs"
                }`}
                id={`trip-card-${trip.id}`}
              >
                {/* Trip Header with Delete icon */}
                <div className="flex items-center justify-between border-b border-m3-outline-variant/30 pb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-base font-bold text-m3-on-surface">
                      Trip #{trip.id.replace("trip-", "")}
                    </span>
                    {tripRequests.length > 0 && (
                      <span className="font-mono text-[10px] font-bold text-m3-on-surface-variant bg-m3-surface-container-high border border-m3-outline-variant/40 px-2 py-1 rounded-chip uppercase tracking-widest leading-none">
                        {Array.from(
                          new Set(tripRequests.map((r) => r.floor)),
                        ).join(", ")}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {(() => {
                      const efficiency = getTripEfficiency(tripRequests);
                      if (!efficiency) return null;
                      return (
                        <div
                          className={`flex items-center gap-1 border px-2 py-1 rounded-chip text-[9px] font-mono font-bold tracking-widest uppercase select-none ${efficiency.color}`}
                          title={`Efficiency: ${efficiency.label}`}
                        >
                          {efficiency.shortLabel}
                        </div>
                      );
                    })()}
                    <div className="relative">
                      <button
                        onClick={() =>
                          setOpenMenuTripId(
                            openMenuTripId === trip.id ? null : trip.id,
                          )
                        }
                        className="state-overlay text-m3-on-surface-variant hover:text-m3-on-surface rounded-full p-2 transition-colors cursor-pointer"
                        title="Trip Options"
                        aria-label="Trip Options"
                      >
                        <Icon name="menu-dots-vertical" size={ICON.xs} />
                      </button>

                      {openMenuTripId === trip.id && (
                        <div className="absolute right-0 top-full mt-1 z-30 w-36 rounded-card-sm border border-m3-outline-variant/40 bg-m3-surface-container-highest py-1 shadow-md animate-fade-in">
                          <button
                            onClick={() => {
                              onDeleteTrip(trip.id);
                              setOpenMenuTripId(null);
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-bold text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                          >
                            <Icon name="trash" size={ICON.xs} />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* List of Tasks added to this trip */}
                <div className="my-2 space-y-2">
                  {sortedTripRequests.length === 0 ? (
                    <div className="py-6 text-center rounded-card-sm border-2 border-dashed border-m3-outline-variant/40 bg-m3-surface/30 text-m3-on-surface-variant flex flex-col items-center justify-center gap-2 transition-all hover:bg-m3-surface-container/50">
                      <div className="bg-m3-surface-container-high p-2 rounded-full mb-1">
                        <Icon
                          name="plus"
                          size={ICON.sm}
                          className="text-m3-on-surface-variant"
                        />
                      </div>
                      <span className="text-xs font-bold leading-relaxed px-3">
                        Drag and drop requests here
                      </span>
                    </div>
                  ) : (
                    sortedTripRequests.map((req, index) => {
                      const barClass = getRequestBarColor(req);
                      const isCriticalStyle = req.isCritical
                        ? "bg-red-500/5 border-red-500/20"
                        : "bg-m3-surface";

                      const isDragging =
                        reorderDragState?.tripId === trip.id &&
                        reorderDragState?.startIndex === index;
                      const isOver =
                        reorderDragState?.tripId === trip.id &&
                        reorderDragState?.overIndex === index;

                      return (
                        <div
                          key={req.id}
                          onClick={() => onRequestClick(req)}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              "text/x-reorder",
                              JSON.stringify({ tripId: trip.id, index }),
                            );
                            e.dataTransfer.effectAllowed = "move";
                            setReorderDragState({
                              tripId: trip.id,
                              startIndex: index,
                              overIndex: index,
                            });
                          }}
                          onDragOver={(e) => {
                            if (reorderDragState?.tripId === trip.id) {
                              e.preventDefault();
                              e.dataTransfer.dropEffect = "move";
                              if (reorderDragState.overIndex !== index) {
                                setReorderDragState((prev) =>
                                  prev ? { ...prev, overIndex: index } : null,
                                );
                              }
                            }
                          }}
                          onDrop={(e) => {
                            e.stopPropagation();
                            if (reorderDragState?.tripId === trip.id) {
                              e.preventDefault();
                              if (
                                reorderDragState.startIndex !== index &&
                                onReorderTripRequests
                              ) {
                                onReorderTripRequests(
                                  trip.id,
                                  reorderDragState.startIndex,
                                  index,
                                );
                              }
                              setReorderDragState(null);
                            }
                          }}
                          onDragEnd={() => setReorderDragState(null)}
                          className={`group flex items-center justify-between rounded-card-sm border border-m3-outline-variant/30 px-3 py-2 transition-all hover:bg-m3-surface-container-high cursor-pointer ${isCriticalStyle} ${
                            isDragging ? "opacity-30" : ""
                          } ${
                            isOver && !isDragging
                              ? reorderDragState.startIndex < index
                                ? "border-b-2 border-b-m3-primary/70 mb-2"
                                : "border-t-2 border-t-m3-primary/70 mt-2"
                              : ""
                          }`}
                        >
                          {/* Left Colored bar and info */}
                          <div className="flex items-center overflow-hidden">
                            <div className="w-0 opacity-0 overflow-hidden group-hover:w-4 group-hover:mr-2 group-hover:opacity-100 cursor-grab hover:text-m3-primary/80 text-m3-on-surface-variant/40 transition-all duration-200 flex items-center justify-center shrink-0">
                              <Icon
                                name="grip-dots-vertical"
                                size={ICON.xs}
                                className="shrink-0"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-4 w-1 rounded-full shrink-0 ${barClass.split(" ")[0]}`}
                              />
                              <span className="font-display text-sm font-bold tracking-tight text-m3-on-surface select-all">
                                {req.room}
                              </span>
                              <span className="text-xs text-m3-on-surface-variant select-none">
                                |
                              </span>
                              <span className="truncate font-sans text-xs font-semibold text-m3-on-surface-variant">
                                {req.type}
                              </span>
                            </div>
                          </div>

                          {/* Right timer / duration and delete action */}
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono text-[11px] font-bold tracking-widest ${barClass.split(" ")[1]}`}
                            >
                              {getTravelTimeLabel(
                                getMaxTimeForRequest(req.type) -
                                  req.elapsedSeconds,
                              )}
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onRemoveRequestFromTrip(trip.id, req.id);
                              }}
                              className="text-m3-on-surface-variant hover:text-red-500 hover:bg-red-500/5 rounded-full p-1 transition-colors cursor-pointer"
                              title="Remove from Trip"
                            >
                              <Icon name="cross-small" size={ICON.xs} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Server Assignment and Dispatch Action Area */}
                {tripRequests.length > 0 && (
                  <div className="mt-1.5 pt-1.5 border-t border-m3-outline-variant/30 relative flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      {/* Optimize Button */}
                      <button
                        type="button"
                        className={`relative flex items-center justify-center gap-1.5 rounded-full font-medium text-xs border px-3 py-1 select-none h-[32px] shrink-0 outline-none transition-all ${
                          isOptimizable
                            ? "bg-m3-primary text-m3-on-primary border-m3-outline-variant/40 cursor-pointer focus-visible:ring-2 focus-visible:ring-m3-primary/50 shadow-sm hover:shadow-md hover:bg-m3-primary/90"
                            : "bg-m3-surface-container text-m3-on-surface-variant/50 border-m3-outline-variant/20 cursor-not-allowed opacity-60"
                        }`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isOptimizable) {
                            onOptimizeTrip(trip.id);
                          }
                        }}
                        disabled={!isOptimizable}
                        title={
                          isOptimizable
                            ? "Optimize Trip Order"
                            : "Trip is already optimized"
                        }
                      >
                        <Icon name="sparkles" size={ICON.xs} />
                        Optimize
                      </button>

                      <div className="flex-1 relative">
                        <div className="flex justify-end h-[32px]">
                          {assignedServer ? (
                            <button
                              onClick={() =>
                                setOpenAssignTripId(
                                  openAssignTripId === trip.id ? null : trip.id,
                                )
                              }
                              className="state-overlay flex items-center justify-center gap-2 rounded-full bg-m3-surface-container-high border border-m3-outline-variant/30 py-1 pl-1 pr-3 transition-all shadow-xs hover:shadow-md hover:bg-m3-surface-container-highest cursor-pointer h-full"
                            >
                              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-m3-primary-container text-m3-on-primary-container font-bold text-[10px] select-none overflow-hidden">
                                {assignedServer.profilePhoto ? (
                                  <img
                                    src={assignedServer.profilePhoto}
                                    alt={assignedServer.name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  assignedServer.avatar
                                )}
                              </div>
                              <span className="font-sans text-xs font-bold text-m3-on-surface">
                                {assignedServer.name}
                              </span>
                              <Icon
                                name="angle-right"
                                size={ICON.xs}
                                className="text-m3-on-surface-variant ml-1"
                              />
                            </button>
                          ) : (
                            <button
                              onClick={() =>
                                setOpenAssignTripId(
                                  openAssignTripId === trip.id ? null : trip.id,
                                )
                              }
                              className="state-overlay flex items-center justify-center gap-1 rounded-full bg-m3-secondary-container py-1 pl-4 pr-3 font-sans text-xs font-bold text-m3-on-secondary-container hover:bg-m3-secondary-container/85 transition-all shadow-xs hover:shadow-md cursor-pointer h-full"
                            >
                              <span>Assign</span>
                              <Icon name="angle-right" size={ICON.sm} />
                            </button>
                          )}
                        </div>

                        {/* Dropdown Menu for Server Selection */}
                        {openAssignTripId === trip.id && (
                          <div className="absolute right-0 bottom-full mb-2 z-30 w-64 rounded-card-sm border border-m3-outline-variant/40 bg-m3-surface-container-highest p-3 shadow-2xl animate-fade-in max-h-56 overflow-y-auto">
                            <div className="mb-3 flex items-center justify-between px-2 pb-2 border-b border-m3-outline-variant/30">
                              <span className="text-[10px] font-black text-m3-on-surface-variant uppercase tracking-wider">
                                {assignedServer
                                  ? "Change Server"
                                  : `Select Server for Trip #${trip.id.replace("trip-", "")}`}
                              </span>
                              <button
                                onClick={() => setOpenAssignTripId(null)}
                                className="cursor-pointer"
                              >
                                <Icon
                                  name="cross-small"
                                  size={ICON.xs}
                                  className="text-m3-on-surface-variant hover:text-m3-on-surface"
                                />
                              </button>
                            </div>

                            <div className="space-y-1">
                              {servers.map((srv) => {
                                const isFree = srv.status === "FREE";
                                return (
                                  <button
                                    key={srv.id}
                                    onClick={() => {
                                      onAssignServer(trip.id, srv.id);
                                      setOpenAssignTripId(null);
                                    }}
                                    className="flex w-full items-center justify-between rounded-button p-2 px-3 text-left transition-colors hover:bg-m3-surface-container-high text-m3-on-surface cursor-pointer"
                                  >
                                    <div className="flex items-center gap-3">
                                      <div
                                        className={`flex h-6 w-6 items-center justify-center rounded-full text-white font-bold text-[10px] overflow-hidden ${isFree ? "bg-emerald-600" : "bg-amber-600"}`}
                                      >
                                        {srv.profilePhoto ? (
                                          <img
                                            src={srv.profilePhoto}
                                            alt={srv.name}
                                            className="h-full w-full object-cover"
                                          />
                                        ) : (
                                          srv.avatar
                                        )}
                                      </div>
                                      <span className="font-sans text-xs font-semibold text-m3-on-surface">
                                        {srv.name}
                                      </span>
                                    </div>
                                    <span
                                      className={`rounded-chip px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-widest ${
                                        isFree
                                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                                      }`}
                                    >
                                      {srv.status}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {assignedServer && (
                      <button
                        onClick={() => onDispatchTrip(trip.id)}
                        className="state-overlay flex w-full items-center justify-center gap-2 rounded-full py-3 font-mono text-[11px] font-bold tracking-widest transition-all cursor-pointer bg-m3-primary text-m3-on-primary hover:shadow-md"
                      >
                        <Icon name="play" size={ICON.xs} />
                        <span>START TRIP</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}