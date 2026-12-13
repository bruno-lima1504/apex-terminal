'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

const requests = {
  confirm: (id: string) => ({ path: `/reservations/${id}/confirm`, method: 'PATCH' }),
  checkin: (id: string) => ({ path: `/reservations/${id}/checkin`, method: 'PATCH' }),
  cancel: (id: string) => ({ path: `/reservations/${id}`, method: 'DELETE' }),
};

const inputSchema = z.object({
  id: z.uuid(),
  intent: z.enum(['confirm', 'checkin', 'cancel']),
});

export interface StatusActionState {
  error?: string;
  /** Changes on every completed action, so the client can react to it. */
  completedAt?: number;
}

export async function changeStatusAction(
  _: StatusActionState,
  formData: FormData,
): Promise<StatusActionState> {
  const parsed = inputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: 'Ação inválida.', completedAt: Date.now() };

  const { id, intent } = parsed.data;
  const { path, method } = requests[intent](id);
  const result = await apiFetch(path, { method });

  // Refresh both the detail and the list (status badges) after any change.
  revalidatePath(`/reservations/${id}`);
  revalidatePath('/reservations');

  return result.ok
    ? { completedAt: Date.now() }
    : { error: errorMessage(result.error), completedAt: Date.now() };
}
