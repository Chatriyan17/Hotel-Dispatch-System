/** Top-level navigation destinations. */
export type NavTab = "Overview" | "Operations" | "History" | "Analytics";

export interface GuestRequest {
  id: string; // e.g. "req-1"
  room: string; // e.g. "801"
  floor: string; // e.g. "F8"
  type: string; // e.g. "Breakfast"
  details?: string[];
  isCritical: boolean;
  elapsedSeconds: number; // counts up in real-time
  status: "unassigned" | "trip-building" | "assigned" | "completed";
}

export function getMaxTimeForRequest(type: string): number {
  if (type.includes("Supply") || type.includes("Supplies")) {
    return 900; // 15 mins
  }
  return 1800; // 30 mins for Food, Drinks, Scheduled, Cleaning, Tray Pickup
}

export interface Trip {
  id: string; // e.g. "12", "13"
  floorsLabel: string; // e.g. "F8 & F9"
  requestIds: string[]; // references to GuestRequest.id
  sortBy: "TIME" | "ROOM";
  serverId: string | null; // ID of assigned server
  status?: "building" | "dispatched";
}

export interface Server {
  id: string;
  name: string;
  avatar: string;
  profilePhoto?: string;
  status: "FREE" | "ON TRIP" | "IN ROOM";
  floorLabel?: string; // e.g. "Floor 8"
  stopsCount?: number; // e.g. 3
  minutesLeft?: number; // e.g. 6 (counts down)
  activeTripId: string | null;
}

export interface ProximityRequest {
  id: string;
  serverId: string; // the server this is offered to (e.g., Divya)
  room: string; // e.g. "1102"
  type: string; // e.g. "towel"
  details?: string[];
  status: "pending" | "accepted" | "rejected";
}
