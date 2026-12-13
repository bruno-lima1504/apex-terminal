export const ROLES = ["ADMIN", "AGENT", "VIEWER"] as const;
export type Role = (typeof ROLES)[number];

export const RESERVATION_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "CHECKED_IN",
  "COMPLETED",
  "CANCELLED",
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export type SlotType =
  "VIP_LOUNGE" | "HANGAR" | "BOARDING_GATE" | "GROUND_SERVICE";
export type PassengerCategory = "VIP" | "CREW" | "SERVICE_PROVIDER";

export interface ReservationDetails {
  id: string;
  status: ReservationStatus;
  scheduledAt: string;
  createdAt: string;
  createdBy: string;
  slot: { id: string; name: string; type: SlotType };
  passenger: { id: string; fullName: string; category: PassengerCategory };
}

export interface ReservationPage {
  items: ReservationDetails[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface Slot {
  id: string;
  name: string;
  type: SlotType;
  active: boolean;
}

export interface Passenger {
  id: string;
  fullName: string;
  document: string;
  category: PassengerCategory;
}

/** Error body returned by the API: domain errors carry a stable `code`. */
/** Mirrors the API's single error body ({ statusCode, code, message, errors? }). */
export interface ApiError {
  status: number;
  code?: string;
  message: string;
  /** Present on 400 VALIDATION_ERROR: one entry per invalid field. */
  errors?: { field: string; message: string }[];
}
