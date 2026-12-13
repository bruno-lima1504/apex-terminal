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
};

export function errorMessage(error: ApiError): string {
  if (error.code && messagesByCode[error.code])
    return messagesByCode[error.code];
  if (error.status === 403) return messagesByCode.INSUFFICIENT_ROLE;
  if (error.status >= 500)
    return "O servidor não conseguiu processar a solicitação. Tente novamente.";
  return Array.isArray(error.message) ? error.message.join(" ") : error.message;
}

/**
 * Splits the API's 400 messages ("field: message") into per-field errors so
 * the form can show them next to the right input.
 */
export function fieldErrors(error: ApiError): Record<string, string> {
  if (error.status !== 400 || !Array.isArray(error.message)) return {};
  return Object.fromEntries(
    error.message.map((message) => {
      const [field, ...rest] = message.split(": ");
      return [field, rest.join(": ")];
    }),
  );
}
