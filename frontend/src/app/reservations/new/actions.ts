'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/errors';
import {
  type ReservationFormErrors,
  reservationFormSchema,
  toFieldErrors,
} from '@/lib/reservation-schema';

export interface CreateReservationState {
  errors?: ReservationFormErrors;
}

export async function createReservationAction(
  _: CreateReservationState,
  formData: FormData,
): Promise<CreateReservationState> {
  // Same schema as the browser: the server never trusts client validation.
  const parsed = reservationFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: toFieldErrors(parsed.error) };

  const result = await apiFetch<{ id: string }>('/reservations', {
    method: 'POST',
    body: JSON.stringify(parsed.data),
  });

  if (!result.ok) {
    const byField = fieldErrors(result.error);
    return {
      errors: {
        slotId: byField.slotId,
        passengerId: byField.passengerId,
        date: byField.scheduledAt,
        form: errorMessage(result.error),
      },
    };
  }

  revalidatePath('/reservations');
  redirect(`/reservations/${result.data.id}`);
}
