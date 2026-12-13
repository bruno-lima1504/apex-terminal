import type { PassengerCategory, ReservationStatus, SlotType } from "./types";

/**
 * The terminal operates in Brasília time: the UI shows and accepts local time,
 * the API stores UTC. Brazil has had no daylight saving since 2019, so the
 * offset is fixed, which keeps the form-to-UTC conversion a plain string.
 */
export const TERMINAL_TIME_ZONE = "America/Sao_Paulo";
export const TERMINAL_UTC_OFFSET = "-03:00";

const dateTimeFormat = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: TERMINAL_TIME_ZONE,
});

export const formatDateTime = (iso: string) =>
  dateTimeFormat.format(new Date(iso));

export const statusLabel: Record<ReservationStatus, string> = {
  PENDING: "Pendente",
  CONFIRMED: "Confirmada",
  CHECKED_IN: "Check-in feito",
  COMPLETED: "Concluída",
  CANCELLED: "Cancelada",
};

export const slotTypeLabel: Record<SlotType, string> = {
  VIP_LOUNGE: "Sala VIP",
  HANGAR: "Hangar",
  BOARDING_GATE: "Portão de embarque",
  GROUND_SERVICE: "Serviço de solo",
};

export const categoryLabel: Record<PassengerCategory, string> = {
  VIP: "Passageiro VIP",
  CREW: "Tripulação",
  SERVICE_PROVIDER: "Prestador de serviço",
};
