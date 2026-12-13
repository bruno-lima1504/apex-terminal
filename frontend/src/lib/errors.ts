import type { ApiError } from "./types";

/** Messages for the stable domain error codes returned by the API. */
const messagesByCode: Record<string, string> = {
  INVALID_CREDENTIALS: "E-mail ou senha inválidos.",
  INSUFFICIENT_ROLE: "Você não tem permissão para esta ação.",
  RESERVATION_NOT_FOUND: "Reserva não encontrada.",
  SLOT_NOT_FOUND: "Recurso não encontrado.",
  PASSENGER_NOT_FOUND: "Passageiro não encontrado.",
  SLOT_UNAVAILABLE: "Este recurso está indisponível para reservas.",
  SLOT_ALREADY_BOOKED:
    "Já existe uma reserva confirmada para este recurso neste horário.",
  CANCELLATION_WINDOW_EXPIRED:
    "Cancelamentos só são permitidos com pelo menos 4 horas de antecedência.",
  INVALID_STATUS_TRANSITION:
    "Esta ação não é permitida no status atual da reserva.",
  RESERVATION_IMMUTABLE:
    "Reservas concluídas ou canceladas não podem ser alteradas.",
  INVALID_SLOT_TIME: "Escolha um horário futuro, em hora cheia.",
  VALIDATION_ERROR: "Verifique os campos destacados.",
  FORBIDDEN: "Você não tem permissão para esta ação.",
  API_UNAVAILABLE:
    "Não foi possível falar com o servidor. Verifique sua conexão e tente novamente.",
};

export function errorMessage(error: ApiError): string {
  if (error.code && messagesByCode[error.code])
    return messagesByCode[error.code];
  if (error.status >= 500)
    return "O servidor não conseguiu processar a solicitação. Tente novamente.";
  return error.message;
}

/** Indexes a VALIDATION_ERROR's `errors` by field, to show each next to its input. */
export function fieldErrors(error: ApiError): Record<string, string> {
  return Object.fromEntries(
    (error.errors ?? []).map(({ field, message }) => [field, message]),
  );
}

/**
 * Server or network failure: worth retrying. Pages throw these so the
 * error.tsx boundary offers "Tentar novamente"; 4xx stay inline.
 */
export function isTransient(error: ApiError): boolean {
  return error.status >= 500;
}
