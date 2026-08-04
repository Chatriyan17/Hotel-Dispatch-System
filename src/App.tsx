import React, { useState, useEffect, useRef } from "react";
import SideRail from "./components/SideRail";
import Header from "./components/Header";
import RequestsColumn from "./components/RequestsColumn";
import TripBuildingColumn from "./components/TripBuildingColumn";
import ServersColumn from "./components/ServersColumn";
import NewRequestModal from "./components/NewRequestModal";
import RequestDetailsModal from "./components/RequestDetailsModal";

import {
  GuestRequest,
  Server,
  Trip,
  ProximityRequest,
  NavTab,
  getMaxTimeForRequest,
} from "./types";
import {
  INITIAL_REQUESTS,
  INITIAL_TRIPS,
  INITIAL_SERVERS,
  INITIAL_PROXIMITY_REQUESTS,
} from "./initialData";

// Sound Synthesizer for high-end mission-critical alerts without external assets
class DispatchAudioEngine {
  private ctx: AudioContext | null = null;

  private init() {
    if (!this.ctx) {
      this.ctx = new (
        window.AudioContext || (window as any).webkitAudioContext
      )();
    }
  }

  playBeep(
    frequency: number,
    type: OscillatorType,
    duration: number,
    volume: number = 0.1,
  ) {
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);

      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        this.ctx.currentTime + duration,
      );

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn("Audio Context not allowed or failed:", e);
    }
  }

  playCriticalAlert() {
    this.playBeep(520, "sine", 0.15, 0.12);
    setTimeout(() => this.playBeep(660, "sine", 0.2, 0.12), 120);
  }

  playSuccessAlert() {
    this.playBeep(880, "sine", 0.1, 0.1);
    setTimeout(() => this.playBeep(1100, "sine", 0.15, 0.08), 80);
  }

  playDispatchWhoosh() {
    this.playBeep(330, "triangle", 0.3, 0.15);
  }

  playRejectBuzz() {
    this.playBeep(180, "sawtooth", 0.25, 0.08);
  }
}

const audio = new DispatchAudioEngine();

export default function App() {
  // Application Data States
  const [requests, setRequests] = useState<GuestRequest[]>(() => [
    ...INITIAL_REQUESTS,
  ]);
  const [trips, setTrips] = useState<Trip[]>(() => {
    // Let's seed initial trips with their corresponding state
    // In our seed, 801 and 803 are in unassigned. Let's put req-402 in trip-13.
    return [...INITIAL_TRIPS];
  });
  const [servers, setServers] = useState<Server[]>(() => [...INITIAL_SERVERS]);
  const [proximityRequests, setProximityRequests] = useState<
    ProximityRequest[]
  >(() => [...INITIAL_PROXIMITY_REQUESTS]);

  const serversRef = useRef<Server[]>(servers);
  const proximityRequestsRef = useRef<ProximityRequest[]>(proximityRequests);
  useEffect(() => {
    serversRef.current = servers;
    proximityRequestsRef.current = proximityRequests;
  }, [servers, proximityRequests]);

  const [deletedTripBackup, setDeletedTripBackup] = useState<{
    trip: Trip;
    timeoutId: NodeJS.Timeout;
  } | null>(null);

  // UI Control States
  const [isNewRequestModalOpen, setIsNewRequestModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<GuestRequest | null>(
    null,
  );
  const [isSimulationActive, setIsSimulationActive] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [activeTab, setActiveTab] = useState<NavTab>("Operations");
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const stored = localStorage.getItem("theme");
    return stored ? stored === "dark" : false;
  });

  const handleToggleTheme = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem("theme", next ? "dark" : "light");
      return next;
    });
  };

  // Apply the theme class to <html>, which is what every colour token keys off.
  //
  // The suppression has to live here rather than in the click handler: the class
  // swap happens in this effect, so releasing from the handler can re-enable
  // transitions *before* the new theme is applied, which re-opens the wedge this
  // is meant to prevent (see `.theme-switching` in index.css).
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.add("theme-switching");

    if (isDarkMode) {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.add("light");
      root.classList.remove("dark");
    }

    // Force a style flush so the new colours are committed while transitions
    // are still off; only then is it safe to re-enable them.
    void root.offsetHeight;

    const release = () => root.classList.remove("theme-switching");
    // rAF is paused in hidden tabs, so a timer backs it up — otherwise the class
    // could strand and disable every transition in the app. Both are idempotent.
    const raf = requestAnimationFrame(() => requestAnimationFrame(release));
    const timer = window.setTimeout(release, 150);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      release();
    };
  }, [isDarkMode]);

  // Next ID Auto-increments
  const nextTripIdRef = useRef(14);
  const nextRequestIdRef = useRef(10);

  // Real-time Simulation Engine Effect
  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    if (isSimulationActive) {
      intervalId = setInterval(() => {
        const increment = speedMultiplier;

        // 1. Update active request times
        setRequests((prevRequests) =>
          prevRequests.map((req) => {
            if (req.status === "unassigned" || req.status === "trip-building") {
              const newSeconds = req.elapsedSeconds + increment;
              const maxTime = getMaxTimeForRequest(req.type);
              const oldTimeRemaining = maxTime - req.elapsedSeconds;
              const newTimeRemaining = maxTime - newSeconds;

              // Play dynamic subtle alert if request crosses thresholds in 1x speed mode
              if (speedMultiplier === 1) {
                if (oldTimeRemaining > 600 && newTimeRemaining <= 600) {
                  // Escaped to At-Risk
                  audio.playBeep(440, "sine", 0.2, 0.05);
                } else if (oldTimeRemaining > 300 && newTimeRemaining <= 300) {
                  // Escaped to Breach!
                  audio.playCriticalAlert();
                }
              }
              return { ...req, elapsedSeconds: newSeconds };
            }
            return req;
          }),
        );

        // 2. Decrement servers remaining transit time
        setServers((prevServers) =>
          prevServers.map((srv) => {
            if (srv.status === "ON TRIP" && srv.minutesLeft !== undefined) {
              // Approx: 60s of elapsed system time is 1 min of transit time.
              // So, we accumulate a simulated reduction.
              // For simplicity, we reduce by 1 minute every 30 simulated seconds
              // to make the demo lively!
              const threshold = 30; // 30 simulated seconds = 1 minute countdown progress

              // We'll deduct based on accumulated simulated seconds.
              // Let's decrement minutesLeft with some probability or on step
              // To make it very responsive, let's keep track of seconds in a custom property
              // or let it decrement on tick.
              // Let's create a highly robust visual simulation:
              // Rush hour mode: servers move slightly faster too
              const tickReduction =
                Math.random() < 0.1 * speedMultiplier ? 1 : 0;
              const nextMins = Math.max(0, srv.minutesLeft - tickReduction);

              if (nextMins === 0 && srv.minutesLeft > 0) {
                // Trip finished naturally!
                audio.playSuccessAlert();
                // Release the server later via state updates to prevent state race condition
                setTimeout(() => handleNaturalTripCompletion(srv.id), 0);
              }

              return {
                ...srv,
                minutesLeft: nextMins,
              };
            }
            return srv;
          }),
        );

        // 3. Occasionally trigger random incoming guest requests to keep the board alive!
        // Rush hour mode: much higher chance of new requests (approx every 10-12s)
        if (Math.random() < 0.08 * speedMultiplier) {
          triggerRandomIncomingRequest();
        }

        // 4. Occasionally trigger a random proximity request for servers on a trip
        if (Math.random() < 0.15 * speedMultiplier) {
          triggerRandomProximityRequest();
        }
      }, 1000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isSimulationActive, speedMultiplier]);

  // Create a randomized proximity request for a server currently on a trip
  const triggerRandomProximityRequest = () => {
    const activeServers = serversRef.current.filter(
      (s) => s.status === "ON TRIP" && s.floorLabel,
    );
    if (activeServers.length === 0) return;

    const randomServer =
      activeServers[Math.floor(Math.random() * activeServers.length)];

    // Parse the floor label, e.g. "Floor 8 & 9" -> [8, 9]
    const floorsStr = randomServer.floorLabel || "";
    const floorNumbers = floorsStr.match(/\d+/g);
    if (!floorNumbers || floorNumbers.length === 0) return;

    const randomFloor =
      floorNumbers[Math.floor(Math.random() * floorNumbers.length)];

    // Generate a room number for that floor, e.g. "805"
    const randomRoomStr = `${randomFloor}${String(
      Math.floor(Math.random() * 15) + 1,
    ).padStart(2, "0")}`;

    const SUB_OPTIONS: Record<string, string[]> = {
      Supplies: [
        "Towels",
        "Soap",
        "Shampoo",
        "Toilet Paper",
        "Toothbrush",
        "Bottled Water",
      ],
      "Food & Drinks": [
        "Burger",
        "Pasta",
        "Salad",
        "Soda",
        "Coffee",
        "Tea",
        "Dessert",
      ],
      "In-room Activity": [
        "Housekeeping",
        "Turn-down Service",
        "Maintenance",
        "Luggage Assistance",
      ],
      Pickups: ["Food Tray", "Laundry Bag", "Empty Glasses", "Trash"],
    };

    const types = ["Supplies", "Food & Drinks", "In-room Activity", "Pickups"];
    const selectedType = types[Math.floor(Math.random() * types.length)];
    const availableDetails = SUB_OPTIONS[selectedType];
    const selectedDetails = availableDetails
      ? [availableDetails[Math.floor(Math.random() * availableDetails.length)]]
      : undefined;

    const newProxId = `prox-${Math.floor(Math.random() * 100000)}`;

    // Ensure we don't spam the exact same room
    const exists = proximityRequestsRef.current.find(
      (pr) => pr.room === randomRoomStr && pr.status === "pending",
    );
    if (exists) return;

    // Optional: Only allow a small number of pending prox requests
    if (
      proximityRequestsRef.current.filter((pr) => pr.status === "pending")
        .length >= 3
    )
      return;

    // Play subtle chime for new proximity
    audio.playBeep(880, "sine", 0.1, 0.05);

    setProximityRequests((prev) => [
      ...prev,
      {
        id: newProxId,
        serverId: randomServer.id,
        room: randomRoomStr,
        type: selectedType,
        details: selectedDetails,
        status: "pending",
      },
    ]);
  };

  // Create a randomized guest request automatically
  const triggerRandomIncomingRequest = () => {
    const randomFloor = Math.floor(Math.random() * 12) + 1;
    const randomRoomNum = Math.floor(Math.random() * 20) + 1;
    const selectedRoom = `${randomFloor}${randomRoomNum.toString().padStart(2, "0")}`;

    const SUB_OPTIONS: Record<string, string[]> = {
      Supplies: [
        "Towels",
        "Soap",
        "Shampoo",
        "Toilet Paper",
        "Toothbrush",
        "Bottled Water",
      ],
      "Food & Drinks": [
        "Burger",
        "Pasta",
        "Salad",
        "Soda",
        "Coffee",
        "Tea",
        "Dessert",
      ],
      "In-room Activity": [
        "Housekeeping",
        "Turn-down Service",
        "Maintenance",
        "Luggage Assistance",
      ],
      Pickups: ["Food Tray", "Laundry Bag", "Empty Glasses", "Trash"],
    };
    const types = ["Supplies", "Food & Drinks", "In-room Activity", "Pickups"];
    const selectedType = types[Math.floor(Math.random() * types.length)];
    const availableDetails = SUB_OPTIONS[selectedType];
    const selectedDetails = availableDetails
      ? [availableDetails[Math.floor(Math.random() * availableDetails.length)]]
      : undefined;
    const isCritical = Math.random() < 0.25;

    handleAddRequest(selectedRoom, selectedType, isCritical, selectedDetails);
  };

  // Natural completion when countdown reaches 0
  const handleNaturalTripCompletion = (serverId: string) => {
    let completedTripId: string | null = null;
    let completedRequestIds: string[] = [];

    setServers((prev) =>
      prev.map((s) => {
        if (s.id === serverId) {
          completedTripId = s.activeTripId;
          return {
            ...s,
            status: "FREE",
            floorLabel: undefined,
            stopsCount: undefined,
            minutesLeft: undefined,
            activeTripId: null,
          };
        }
        return s;
      }),
    );

    if (completedTripId) {
      const tripObj = trips.find((t) => t.id === completedTripId);
      if (tripObj) {
        completedRequestIds = tripObj.requestIds;
        setRequests((prevReqs) =>
          prevReqs.map((r) =>
            completedRequestIds.includes(r.id)
              ? { ...r, status: "completed" }
              : r,
          ),
        );
      }
      setTrips((prevTrips) =>
        prevTrips.filter((t) => t.id !== completedTripId),
      );
    }

    // Auto-reject any pending proximity requests for this server
    setProximityRequests((prev) =>
      prev.map((pr) =>
        pr.serverId === serverId && pr.status === "pending"
          ? { ...pr, status: "rejected" }
          : pr,
      ),
    );
  };

  // Manual trip completion action
  const handleFinishServerTrip = (serverId: string) => {
    audio.playSuccessAlert();
    let completedTripId: string | null = null;
    let completedRequestIds: string[] = [];

    setServers((prev) =>
      prev.map((s) => {
        if (s.id === serverId) {
          completedTripId = s.activeTripId;
          return {
            ...s,
            status: "FREE",
            floorLabel: undefined,
            stopsCount: undefined,
            minutesLeft: undefined,
            activeTripId: null,
          };
        }
        return s;
      }),
    );

    if (completedTripId) {
      const tripObj = trips.find((t) => t.id === completedTripId);
      if (tripObj) {
        completedRequestIds = tripObj.requestIds;
        setRequests((prevReqs) =>
          prevReqs.map((r) =>
            completedRequestIds.includes(r.id)
              ? { ...r, status: "completed" }
              : r,
          ),
        );
      }
      setTrips((prevTrips) =>
        prevTrips.filter((t) => t.id !== completedTripId),
      );
    }

    // Auto-reject any pending proximity requests for this server
    setProximityRequests((prev) =>
      prev.map((pr) =>
        pr.serverId === serverId && pr.status === "pending"
          ? { ...pr, status: "rejected" }
          : pr,
      ),
    );
  };

  // Add Request Callback
  const handleAddRequest = (
    room: string,
    type: string,
    isCritical: boolean,
    details?: string[],
  ) => {
    const floorCode = `F${room.slice(0, -2)}`;
    const newId = `req-gen-${nextRequestIdRef.current++}`;
    const newReq: GuestRequest = {
      id: newId,
      room,
      floor: floorCode,
      type,
      details,
      isCritical,
      elapsedSeconds: 0,
      status: "unassigned",
    };

    setRequests((prev) => [newReq, ...prev]);
    if (isCritical) {
      audio.playCriticalAlert();
    } else {
      audio.playBeep(520, "sine", 0.1, 0.08);
    }
  };

  // Move request into Trip Building active group
  const handleAddToTrip = (reqId: string, specificTripId?: string | null) => {
    // 1. Locate the request
    const req = requests.find((r) => r.id === reqId);
    if (!req || req.status !== "unassigned") return;

    // Do not allow adding to trip if it's still PREPARING (elapsedSeconds < 90)
    if (req.elapsedSeconds < 90) return;

    // 2. Find the target trip
    let activeTrip: Trip | undefined;
    if (specificTripId) {
      activeTrip = trips.find((t) => t.id === specificTripId);
    } else {
      activeTrip = trips.find((t) => !t.serverId);
    }

    if (!activeTrip) {
      // Create a new trip
      const newTripId = `trip-${nextTripIdRef.current++}`;
      const newTripObj: Trip = {
        id: newTripId,
        floorsLabel: req.floor,
        requestIds: [reqId],
        sortBy: "TIME",
        serverId: null,
      };

      setTrips((prev) => [...prev, newTripObj]);
    } else {
      // Append to the target trip
      const updatedRequestIds = [...activeTrip.requestIds, reqId];

      setTrips((prev) =>
        prev.map((t) =>
          t.id === activeTrip!.id
            ? {
                ...t,
                requestIds: updatedRequestIds,
                // Combine floors label nicely
                floorsLabel: Array.from(
                  new Set(
                    updatedRequestIds
                      .map((id) => requests.find((r) => r.id === id)?.floor)
                      .filter(Boolean),
                  ),
                ).join(" & "),
              }
            : t,
        ),
      );
    }

    // 3. Mark the request status as 'trip-building'
    setRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: "trip-building" } : r)),
    );

    audio.playBeep(640, "sine", 0.08, 0.05);
  };

  // Start a fresh, empty trip in Trip Building column
  const handleStartNewTrip = () => {
    const newTripId = `trip-${nextTripIdRef.current++}`;
    const newTrip: Trip = {
      id: newTripId,
      floorsLabel: "Empty",
      requestIds: [],
      sortBy: "TIME",
      serverId: null,
      status: "building",
    };

    setTrips((prev) => [...prev, newTrip]);
    audio.playBeep(480, "sine", 0.1, 0.05);
  };

  // Suggest a trip automatically based on unassigned requests
  const handleSuggestTrip = () => {
    const unassigned = requests.filter(
      (r) => r.status === "unassigned" && r.elapsedSeconds >= 90,
    );
    if (unassigned.length === 0) {
      audio.playRejectBuzz();
      return;
    }

    // Sort unassigned requests to prioritize critical ones, then by least time remaining
    const sortedUnassigned = [...unassigned].sort((a, b) => {
      if (a.isCritical && !b.isCritical) return -1;
      if (!a.isCritical && b.isCritical) return 1;
      const timeRemainingA = getMaxTimeForRequest(a.type) - a.elapsedSeconds;
      const timeRemainingB = getMaxTimeForRequest(b.type) - b.elapsedSeconds;
      return timeRemainingA - timeRemainingB;
    });

    const seedRequest = sortedUnassigned[0];
    const seedFloorNum =
      parseInt(seedRequest.floor.replace(/\D/g, ""), 10) || 0;

    // Find other requests on the same floor or nearby floors (e.g. +/- 1 floor)
    const suggestedRequests = sortedUnassigned.filter((r) => {
      const floorNum = parseInt(r.floor.replace(/\D/g, ""), 10) || 0;
      return Math.abs(floorNum - seedFloorNum) <= 1;
    });

    // Take up to 4 requests for a suggested trip and optimize their order
    const selectedReqs = suggestedRequests.slice(0, 4);
    selectedReqs.sort((a, b) => {
      const getPriority = (type: string) => {
        if (type === "Pickups") return 3;
        if (type === "In-room Activity") return 2;
        return 1;
      };
      const pA = getPriority(a.type);
      const pB = getPriority(b.type);
      if (pA !== pB) return pA - pB;
      return a.room.localeCompare(b.room, undefined, { numeric: true });
    });

    const tripRequestIds = selectedReqs.map((r) => r.id);
    const uniqueFloors = Array.from(new Set(selectedReqs.map((r) => r.floor)));
    const floorsLabel =
      uniqueFloors.length > 1 ? "Multi" : uniqueFloors[0] || "Mixed";

    const newTripId = `trip-${nextTripIdRef.current++}`;
    const newTrip: Trip = {
      id: newTripId,
      floorsLabel,
      requestIds: tripRequestIds,
      sortBy: "TIME",
      serverId: null,
      status: "building",
    };

    setTrips((prev) => [...prev, newTrip]);
    setRequests((prev) =>
      prev.map((r) =>
        tripRequestIds.includes(r.id) ? { ...r, status: "trip-building" } : r,
      ),
    );
    audio.playBeep(880, "sine", 0.1, 0.1); // Success sound
  };

  // Remove a request from trip building, returning it back to 'unassigned' requests list
  const handleRemoveRequestFromTrip = (tripId: string, reqId: string) => {
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id === tripId) {
          const filteredIds = t.requestIds.filter((id) => id !== reqId);
          return {
            ...t,
            requestIds: filteredIds,
            floorsLabel:
              filteredIds.length > 0
                ? Array.from(
                    new Set(
                      filteredIds
                        .map((id) => requests.find((r) => r.id === id)?.floor)
                        .filter(Boolean),
                    ),
                  ).join(" & ")
                : "Empty",
          };
        }
        return t;
      }),
    );

    setRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: "unassigned" } : r)),
    );

    audio.playBeep(320, "sine", 0.1, 0.05);
  };

  // Assign a server to a specific trip card
  const handleAssignServer = (tripId: string, serverId: string | null) => {
    // If setting to a server, make sure that server isn't already busy, or prompt
    if (serverId) {
      const busyServer = servers.find(
        (s) => s.id === serverId && s.status !== "FREE",
      );
      if (busyServer) {
        // Just warning or handling it nicely by releasing them from prior duties
        setServers((prev) =>
          prev.map((s) =>
            s.id === serverId
              ? { ...s, status: "FREE", activeTripId: null }
              : s,
          ),
        );
      }
    }

    setTrips((prev) =>
      prev.map((t) => (t.id === tripId ? { ...t, serverId } : t)),
    );

    audio.playBeep(580, "sine", 0.12, 0.07);
  };

  // Dispatch the trip (commit the server onto the trip)
  const handleDispatchTrip = (tripId: string) => {
    const tripObj = trips.find((t) => t.id === tripId);
    if (!tripObj || !tripObj.serverId || tripObj.requestIds.length === 0)
      return;

    audio.playDispatchWhoosh();

    // 1. Set server as busy 'ON TRIP'
    const assignedServer = servers.find((s) => s.id === tripObj.serverId);
    const floorsOfTrip: string[] = Array.from(
      new Set(
        tripObj.requestIds
          .map((id) => requests.find((r) => r.id === id)?.floor)
          .filter((f): f is string => !!f),
      ),
    ) as string[];
    const stopCount = tripObj.requestIds.length;
    const estMinutes = stopCount * 3 + 2; // e.g. 3 mins per stop + 2 mins buffer

    setServers((prev) =>
      prev.map((s) => {
        if (s.id === tripObj.serverId) {
          return {
            ...s,
            status: "ON TRIP",
            floorLabel: floorsOfTrip.join(" & "),
            stopsCount: stopCount,
            minutesLeft: estMinutes,
            activeTripId: tripId,
          };
        }
        return s;
      }),
    );

    // 2. Mark requests inside trip as 'assigned'
    setRequests((prev) =>
      prev.map((r) =>
        tripObj.requestIds.includes(r.id) ? { ...r, status: "assigned" } : r,
      ),
    );

    // 3. Keep the trip in the list but lock it or remove from the active building stack.
    // In our UI, once dispatched, it is transferred and managed on the "Servers" column!
    setTrips((prev) =>
      prev.map((t) => (t.id === tripId ? { ...t, status: "dispatched" } : t)),
    );
  };

  // Delete/Discard an entire trip
  const handleDeleteTrip = (tripId: string) => {
    const tripObj = trips.find((t) => t.id === tripId);
    if (!tripObj) return;

    if (tripObj.requestIds.length > 0) {
      if (deletedTripBackup?.timeoutId) {
        clearTimeout(deletedTripBackup.timeoutId);
      }
      const timeoutId = setTimeout(() => {
        setDeletedTripBackup(null);
      }, 8000);
      setDeletedTripBackup({ trip: tripObj, timeoutId });
    }

    // Reset all its requests back to unassigned
    setRequests((prev) =>
      prev.map((r) =>
        tripObj.requestIds.includes(r.id) ? { ...r, status: "unassigned" } : r,
      ),
    );

    setTrips((prev) => prev.filter((t) => t.id !== tripId));
    audio.playRejectBuzz();
  };

  const handleUndoDeleteTrip = () => {
    if (!deletedTripBackup) return;

    clearTimeout(deletedTripBackup.timeoutId);
    const { trip } = deletedTripBackup;

    setTrips((prev) => [...prev, trip]);
    setRequests((prev) =>
      prev.map((r) =>
        trip.requestIds.includes(r.id) ? { ...r, status: "trip-building" } : r,
      ),
    );
    setDeletedTripBackup(null);
  };

  // Optimize trip sorting
  const handleOptimizeTrip = (tripId: string) => {
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id === tripId) {
          const tripReqs = t.requestIds
            .map((id) => requests.find((r) => r.id === id))
            .filter((r): r is GuestRequest => !!r);

          tripReqs.sort((a, b) => {
            const getPriority = (type: string) => {
              if (type === "Pickups") return 3;
              if (type === "In-room Activity") return 2;
              return 1;
            };
            const pA = getPriority(a.type);
            const pB = getPriority(b.type);
            if (pA !== pB) return pA - pB;
            return a.room.localeCompare(b.room, undefined, { numeric: true });
          });

          return { ...t, requestIds: tripReqs.map((r) => r.id) };
        }
        return t;
      }),
    );
    audio.playBeep(480, "sine", 0.05, 0.04);
  };

  // Reorder trip requests manually
  const handleReorderTripRequests = (
    tripId: string,
    startIndex: number,
    endIndex: number,
  ) => {
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id === tripId) {
          const newRequestIds = Array.from(t.requestIds);
          const [removed] = newRequestIds.splice(startIndex, 1);
          newRequestIds.splice(endIndex, 0, removed);
          return { ...t, requestIds: newRequestIds };
        }
        return t;
      }),
    );
  };

  // Reject Proximity Request
  const handleRejectProximity = (proxId: string) => {
    audio.playRejectBuzz();
    setProximityRequests((prev) =>
      prev.map((pr) => (pr.id === proxId ? { ...pr, status: "rejected" } : pr)),
    );
  };

  // Accept Proximity Request: appends the request to the active trip!
  const handleAcceptProximity = (proxId: string) => {
    audio.playSuccessAlert();
    const proxObj = proximityRequests.find((pr) => pr.id === proxId);
    if (!proxObj) return;

    const targetServer = servers.find((s) => s.id === proxObj.serverId);
    if (
      !targetServer ||
      targetServer.status !== "ON TRIP" ||
      !targetServer.activeTripId
    ) {
      // Fallback: create as standard unassigned request if server finished or is free
      handleAddRequest(proxObj.room, proxObj.type, false, proxObj.details);
      setProximityRequests((prev) =>
        prev.map((pr) =>
          pr.id === proxId ? { ...pr, status: "accepted" } : pr,
        ),
      );
      return;
    }

    // 1. Create the request in system
    const floorCode = `F${proxObj.room.slice(0, -2)}`;
    const newId = `req-prox-${nextRequestIdRef.current++}`;
    const newReq: GuestRequest = {
      id: newId,
      room: proxObj.room,
      floor: floorCode,
      type: proxObj.type,
      details: proxObj.details,
      isCritical: false,
      elapsedSeconds: 0,
      status: "assigned",
    };

    setRequests((prev) => [...prev, newReq]);

    // 2. Append to the server's ongoing trip
    const activeTripId = targetServer.activeTripId;
    setTrips((prevTrips) =>
      prevTrips.map((t) => {
        if (t.id === activeTripId) {
          return {
            ...t,
            requestIds: [...t.requestIds, newId],
          };
        }
        return t;
      }),
    );

    // 3. Update server UI representation: +1 stop, +3 mins remaining
    setServers((prevServers) =>
      prevServers.map((s) => {
        if (s.id === targetServer.id) {
          return {
            ...s,
            stopsCount: (s.stopsCount || 0) + 1,
            minutesLeft: (s.minutesLeft || 0) + 3,
          };
        }
        return s;
      }),
    );

    // 4. Mark proximity request as accepted (clearing it from screen)
    setProximityRequests((prev) =>
      prev.map((pr) => (pr.id === proxId ? { ...pr, status: "accepted" } : pr)),
    );
  };

  // Reset demo back to baseline
  const handleResetDemo = () => {
    audio.playBeep(600, "sine", 0.25, 0.1);
    setRequests([...INITIAL_REQUESTS]);
    setTrips([...INITIAL_TRIPS]);
    setServers([...INITIAL_SERVERS]);
    setProximityRequests([...INITIAL_PROXIMITY_REQUESTS]);
    setSpeedMultiplier(1);
    setIsSimulationActive(true);
  };

  // The theme class lives on <html> (set by the effect above) and is
  // deliberately NOT repeated here.
  //
  // There is also no `transition-colors` on this element. Its colours come from
  // custom properties that change on <html>; Chrome does not reliably re-run a
  // transition when only an *inherited* custom property changes, so the
  // transition wedges and the element keeps painting the previous theme. The
  // rest of the UI snaps between themes, so this matches.
  return (
    <div
      className="flex h-screen w-screen flex-col overflow-hidden select-none pb-14 lg:pb-0 bg-app-shell text-m3-on-background"
      id="dispatch-dashboard"
    >
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header bar */}
        <div className="relative shrink-0" style={{ height: 72 }}>
          <Header isDarkMode={isDarkMode} onToggleTheme={handleToggleTheme} />
        </div>
        <div className="mx-auto flex flex-1 min-h-0 w-full flex-col overflow-hidden">

        {deletedTripBackup && (
          <div className="absolute top-20 right-4 z-50 flex items-center justify-between gap-4 rounded-xl border border-m3-outline-variant/40 bg-m3-surface-container-highest px-4 py-3 shadow-lg animate-fade-in text-m3-on-surface">
            <span className="text-xs font-semibold">
              Trip #{deletedTripBackup.trip.id.replace("trip-", "")} deleted
            </span>
            <button
              onClick={handleUndoDeleteTrip}
              className="text-xs font-bold text-m3-primary hover:underline cursor-pointer"
            >
              Undo
            </button>
          </div>
        )}

        {/* Main 3-Column fluid Grid Area */}
        <main
          className="flex-1 grid grid-cols-1 sm:grid-cols-1 lg:grid-cols-[1214fr_314fr] gap-2 sm:gap-3 lg:gap-0 overflow-hidden"
          id="dashboard-columns-grid"
        >
          {/* Content area — an inset panel on the merged surface. Its rounded
              top-right corner is what cuts the concave curve at the point
              where the top bar meets the Servers rail. */}
          <div
            className="relative grid min-h-0 grid-cols-1 md:grid-cols-[1fr_1fr] lg:grid-cols-[618fr_471fr] gap-2 sm:gap-3 lg:gap-4 px-3 sm:px-4 lg:pl-[93px] py-3 sm:py-4 lg:pr-4 rounded-tr-0 lg:rounded-tr-[32px] bg-app-panel"
            id="content-panel"
          >
            <SideRail activeTab={activeTab} onChangeTab={setActiveTab} />
          {activeTab === "Operations" ? (
            <>
              {/* Column 1: Active Requests */}
              <RequestsColumn
                requests={requests}
                onAddRequestClick={() => setIsNewRequestModalOpen(true)}
                onAddToTrip={handleAddToTrip}
                onRequestClick={setSelectedRequest}
              />

              {/* Column 2: Trip Builder compiling station */}
              <TripBuildingColumn
                trips={trips.filter((t) => t.status !== "dispatched")}
                requests={requests}
                servers={servers}
                onStartNewTrip={handleStartNewTrip}
                onSuggestTrip={handleSuggestTrip}
                onRemoveRequestFromTrip={handleRemoveRequestFromTrip}
                onAssignServer={handleAssignServer}
                onDispatchTrip={handleDispatchTrip}
                onDeleteTrip={handleDeleteTrip}
                onOptimizeTrip={handleOptimizeTrip}
                onReorderTripRequests={handleReorderTripRequests}
                onAddToTrip={handleAddToTrip}
                onRequestClick={setSelectedRequest}
              />
            </>
          ) : (
            /* Placeholder for pages not yet built — Servers column stays fixed regardless */
            <div className="lg:col-span-2 flex items-center justify-center rounded-2xl border border-dashed border-m3-outline-variant/50 bg-m3-surface-container/40 text-m3-on-surface-variant text-sm font-medium">
              {activeTab} view coming soon
            </div>
          )}
          </div>

          {/* Column 3: Servers Monitor — always rendered, constant across every tab */}
          <ServersColumn
            servers={servers}
            proximityRequests={proximityRequests}
            requests={requests}
            trips={trips}
            onAcceptProximity={handleAcceptProximity}
            onRejectProximity={handleRejectProximity}
            onFinishServerTrip={handleFinishServerTrip}
          />
        </main>
      </div>

      {/* Slide-over/Piped Modal to Create New Guest Requests */}
      <NewRequestModal
        isOpen={isNewRequestModalOpen}
        onClose={() => setIsNewRequestModalOpen(false)}
        onAddRequest={handleAddRequest}
      />

      {/* Request Details Modal */}
      <RequestDetailsModal
        isOpen={!!selectedRequest}
        onClose={() => setSelectedRequest(null)}
        request={selectedRequest}
      />
      </div>
    </div>
  );
}
