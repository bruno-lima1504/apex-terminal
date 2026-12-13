import "server-only";
import { cache } from "react";
import { apiFetch } from "./api";
import { TERMINAL_UTC_OFFSET } from "./format";
import type {
  Passenger,
  ReservationDetails,
  ReservationPage,
  Slot,
} from "./types";

export interface ReservationFilters {
  status?: string;
  date?: string;
  page?: number;
}

/**
 * Reservations are authenticated, change often and are read right after a
 * mutation, so they are always fetched fresh (no Data Cache). Freshness after
 * a mutation comes from revalidatePath in the Server Actions.
 */
export async function listReservations(filters: ReservationFilters) {
  const query = new URLSearchParams();
  if (filters.status) query.set("status", filters.status);
  if (filters.date) {
    // The day picked in the filter is a Brasília day, not a UTC one.
    query.set("date", filters.date);
    query.set("utcOffset", TERMINAL_UTC_OFFSET);
  }
  query.set("page", String(filters.page ?? 1));
  query.set("perPage", "10");
  return apiFetch<ReservationPage>(`/reservations?${query}`);
}

/** `cache()` dedupes the call between generateMetadata and the page. */
export const getReservation = cache((id: string) =>
  apiFetch<ReservationDetails>(`/reservations/${id}`),
);

/**
 * Slots and passengers are reference data that rarely change and are the same
 * for every user, so they can live in the Data Cache for an hour, tagged for
 * on-demand revalidation (revalidateTag('catalog')).
 */
export function listSlots() {
  return apiFetch<Slot[]>("/slots", {
    cache: "force-cache",
    next: { revalidate: 3600, tags: ["catalog"] },
  });
}

export function listPassengers() {
  return apiFetch<Passenger[]>("/passengers", {
    cache: "force-cache",
    next: { revalidate: 3600, tags: ["catalog"] },
  });
}
