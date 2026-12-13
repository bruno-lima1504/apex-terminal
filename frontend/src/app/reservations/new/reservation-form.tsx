"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { categoryLabel, slotTypeLabel } from "@/lib/format";
import {
  type ReservationFormErrors,
  reservationFormSchema,
  toFieldErrors,
} from "@/lib/reservation-schema";
import type { Passenger, Slot } from "@/lib/types";
import {
  type CreateReservationState,
  createReservationAction,
} from "./actions";

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

/**
 * Client Component: validates with Zod 4 in the browser before submitting,
 * then shows field errors or the API's error coming back from the action.
 */
export function ReservationForm({
  slots,
  passengers,
}: {
  slots: Slot[];
  passengers: Passenger[];
}) {
  const [state, formAction, pending] = useActionState<
    CreateReservationState,
    FormData
  >(createReservationAction, {});
  const [clientErrors, setClientErrors] = useState<ReservationFormErrors>({});
  const errors = { ...state.errors, ...clientErrors };

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const parsed = reservationFormSchema.safeParse(
      Object.fromEntries(formData),
    );
    if (!parsed.success) {
      setClientErrors(toFieldErrors(parsed.error));
      return;
    }
    setClientErrors({});
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      {errors.form && (
        <p role="alert" className="alert-error">
          {errors.form}
        </p>
      )}

      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
        <Field label="Recurso" error={errors.slotId}>
          <select
            name="slotId"
            defaultValue=""
            aria-invalid={!!errors.slotId}
            className="input"
          >
            <option value="" disabled>
              Selecione um recurso…
            </option>
            {slots.map((slot) => (
              <option key={slot.id} value={slot.id} disabled={!slot.active}>
                {slot.name} · {slotTypeLabel[slot.type]}
                {slot.active ? "" : " (indisponível)"}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Passageiro" error={errors.passengerId}>
          <select
            name="passengerId"
            defaultValue=""
            aria-invalid={!!errors.passengerId}
            className="input"
          >
            <option value="" disabled>
              Selecione o passageiro…
            </option>
            {passengers.map((passenger) => (
              <option key={passenger.id} value={passenger.id}>
                {passenger.fullName} · {categoryLabel[passenger.category]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
        <Field label="Data" error={errors.date}>
          <input
            type="date"
            name="date"
            aria-invalid={!!errors.date}
            className="input"
          />
        </Field>

        <Field label="Horário" error={errors.hour}>
          <select
            name="hour"
            defaultValue=""
            aria-invalid={!!errors.hour}
            className="input"
          >
            <option value="" disabled>
              Selecione o horário…
            </option>
            {HOURS.map((hour) => (
              <option key={hour} value={hour}>
                {String(hour).padStart(2, "0")}:00
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="border-l-2 border-sand bg-canvas px-4 py-3 text-xs leading-relaxed text-muted">
        Horários no fuso de Brasília. Cada slot tem duração de 1 hora. A reserva
        inicia como <strong className="font-medium text-ink">Pendente</strong> e
        aguarda confirmação de um agente ou administrador.
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-hairline pt-6">
        <Link href="/reservations" className="btn-secondary">
          Cancelar
        </Link>
        <button type="submit" disabled={pending} className="btn-primary">
          <span>{pending ? "Criando…" : "Criar reserva"}</span>
          {!pending && <span aria-hidden="true">→</span>}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="eyebrow block">{label}</span>
      <div className="mt-1">{children}</div>
      {error && (
        <span className="mt-1.5 block text-xs text-[#8b2635]">{error}</span>
      )}
    </label>
  );
}
