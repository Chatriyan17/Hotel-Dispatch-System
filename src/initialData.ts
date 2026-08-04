import { GuestRequest, Server, Trip, ProximityRequest } from "./types";

export const INITIAL_REQUESTS: GuestRequest[] = [
  {
    id: "req-801",
    room: "801",
    floor: "F8",
    type: "Food & Drinks",
    details: ["Coffee", "Pasta"],
    isCritical: false,
    elapsedSeconds: 180, // 3:00
    status: "unassigned",
  },
  {
    id: "req-803",
    room: "803",
    floor: "F8",
    type: "Supplies",
    details: ["Towels", "Soap"],
    isCritical: false,
    elapsedSeconds: 180, // 3:00
    status: "unassigned",
  },
  {
    id: "req-402",
    room: "402",
    floor: "F4",
    type: "Food & Drinks",
    isCritical: true,
    elapsedSeconds: 720, // 12:00 (Critical/Breach!)
    status: "trip-building",
  },
  {
    id: "req-1102",
    room: "1102",
    floor: "F11",
    type: "Supplies",
    isCritical: false,
    elapsedSeconds: 45,
    status: "assigned",
  },
  {
    id: "req-1203",
    room: "1203",
    floor: "F12",
    type: "Food & Drinks",
    isCritical: false,
    elapsedSeconds: 320, // 5:20
    status: "unassigned",
  },
  {
    id: "req-105",
    room: "105",
    floor: "F1",
    type: "Supplies",
    isCritical: false,
    elapsedSeconds: 90,
    status: "unassigned",
  },
  {
    id: "req-501",
    room: "501",
    floor: "F5",
    type: "In-room Activity",
    isCritical: true,
    elapsedSeconds: 450, // 7:30 (Critical/Breach!)
    status: "assigned",
  },
  {
    id: "req-115",
    room: "115",
    floor: "F1",
    type: "In-room Activity",
    isCritical: true,
    elapsedSeconds: 120, // 2:00
    status: "unassigned",
  },
  {
    id: "req-812",
    room: "812",
    floor: "F8",
    type: "Pickups",
    isCritical: false,
    elapsedSeconds: 15,
    status: "assigned",
  },
];

export const INITIAL_TRIPS: Trip[] = [
  {
    id: "trip-12",
    floorsLabel: "F8 & F9",
    requestIds: [], // We can let user add 801 & 803 to start building or pre-populate it!
    sortBy: "TIME",
    serverId: null,
    status: "building",
  },
  {
    id: "trip-13",
    floorsLabel: "F4",
    requestIds: ["req-402", "req-501"],
    sortBy: "TIME",
    serverId: null,
    status: "building",
  },
  {
    id: "trip-active-arun",
    floorsLabel: "F8",
    requestIds: ["req-812"], // Assuming this was on the trip
    sortBy: "TIME",
    serverId: "srv-arun",
    status: "dispatched",
  },
  {
    id: "trip-active-divya",
    floorsLabel: "F11",
    requestIds: ["req-1102"], // Or some other
    sortBy: "TIME",
    serverId: "srv-divya",
    status: "dispatched",
  },
];

export const INITIAL_SERVERS: Server[] = [
  {
    id: "srv-maria",
    name: "Maria",
    avatar: "MA",
    profilePhoto: "https://randomuser.me/api/portraits/women/47.jpg?nat=in",
    status: "FREE",
    activeTripId: null,
  },
  {
    id: "srv-arun",
    name: "Arun",
    avatar: "AR",
    profilePhoto: "https://randomuser.me/api/portraits/men/53.jpg?nat=in",
    status: "ON TRIP",
    floorLabel: "F8",
    stopsCount: 3,
    minutesLeft: 6,
    activeTripId: "trip-active-arun",
  },
  {
    id: "srv-divya",
    name: "Divya",
    avatar: "DI",
    profilePhoto: "https://randomuser.me/api/portraits/women/72.jpg?nat=in",
    status: "ON TRIP",
    floorLabel: "F11",
    stopsCount: 2,
    minutesLeft: 9,
    activeTripId: "trip-active-divya",
  },
];

export const INITIAL_PROXIMITY_REQUESTS: ProximityRequest[] = [
  {
    id: "prox-1",
    serverId: "srv-divya",
    room: "1102",
    type: "Supplies",
    details: ["Toothbrush"],
    status: "pending",
  },
  {
    id: "prox-2",
    serverId: "srv-divya",
    room: "1106",
    type: "Food & Drinks",
    status: "pending",
  },
];
