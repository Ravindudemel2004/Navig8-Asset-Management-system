import { get, patch, post } from "../../../shared/api/httpClient";

export const roomLabels = {
  lab: "Lab",
  lecture_room: "Lecture room",
  study_room: "Study room",
} as const;

export type RoomKind = keyof typeof roomLabels;
export type LocationKind = "department" | RoomKind;

export interface Location {
  id: string;
  name: string;
  kind: LocationKind | "location";
  parentId: string | null;
}

export interface LocationInput {
  name: string;
  kind: LocationKind;
  parentId: string | null;
}

export function isRoom(kind: Location["kind"]): kind is RoomKind {
  return kind === "lab" || kind === "lecture_room" || kind === "study_room";
}

export function roomPath(location: Location, locations: Location[]): string {
  return [locations.find(parent => parent.id === location.parentId)?.name, location.name]
    .filter(Boolean).join(" / ");
}

export const getLocations = () => get<Location[]>("/api/v1/locations");
export const createLocation = (data: LocationInput) => post<Location>("/api/v1/locations", data);
export const updateLocation = (id: string, data: LocationInput) =>
  patch<Location>(`/api/v1/locations/${encodeURIComponent(id)}`, data);
