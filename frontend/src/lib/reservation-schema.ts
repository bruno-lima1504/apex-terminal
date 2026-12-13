import { z } from "zod";
import { TERMINAL_UTC_OFFSET } from "./format";

/**
 * Create-reservation form schema, used in the browser (instant feedback) and
 * again in the Server Action (never trust the client). The user picks a day
 * and an hour in Brasília time; the API receives the same instant in UTC.
 */
export const reservationFormSchema = z
  .object({
    slotId: z.uuid("Selecione um recurso."),
    passengerId: z.uuid("Selecione um passageiro."),
    date: z.iso.date("Informe a data."),
    hour: z.coerce
      .number("Selecione o horário.")
      .int()
      .min(0, "Selecione o horário.")
      .max(23, "Selecione o horário."),
  })
  .transform(({ date, hour, ...rest }) => ({
    ...rest,
    scheduledAt: new Date(
      `${date}T${String(hour).padStart(2, "0")}:00:00${TERMINAL_UTC_OFFSET}`,
    ).toISOString(),
  }))
  .refine(({ scheduledAt }) => new Date(scheduledAt).getTime() > Date.now(), {
    message: "O horário precisa estar no futuro.",
    path: ["date"],
  });

export type ReservationFormErrors = Partial<
  Record<"slotId" | "passengerId" | "date" | "hour" | "form", string>
>;

export function toFieldErrors(error: z.ZodError): ReservationFormErrors {
  const errors: ReservationFormErrors = {};
  for (const issue of error.issues) {
    const field = String(
      issue.path[0] ?? "form",
    ) as keyof ReservationFormErrors;
    errors[field] ??= issue.message;
  }
  return errors;
}
