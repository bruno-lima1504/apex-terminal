'use client';

import { useActionState, useEffect, useRef } from 'react';
import type { ReservationStatus } from '@/lib/types';
import { changeStatusAction, type StatusActionState } from './actions';

interface Props {
  reservationId: string;
  status: ReservationStatus;
}

/**
 * Client Component: needs pending state, the error from the action and the
 * confirmation dialog before cancelling. Only rendered for AGENT/ADMIN.
 */
export function ReservationActions({ reservationId, status }: Props) {
  const [state, formAction, pending] = useActionState<StatusActionState, FormData>(
    changeStatusAction,
    {},
  );
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Close the confirmation dialog once the cancellation has been processed.
  useEffect(() => {
    dialogRef.current?.close();
  }, [state.completedAt]);

  // Only the transitions the current status allows.
  const canConfirm = status === 'PENDING';
  const canCheckIn = status === 'CONFIRMED';
  const canCancel = status === 'PENDING' || status === 'CONFIRMED';

  if (!canConfirm && !canCheckIn && !canCancel) return null;

  return (
    <div className="space-y-4">
      {state.error && (
        <p role="alert" className="alert-error">
          {state.error}
        </p>
      )}

      <div className="surface-card flex flex-wrap items-center justify-between gap-4 px-8 py-5">
        <span className="eyebrow">Ações disponíveis</span>

        <div className="flex flex-wrap items-center gap-3">
          {canCancel && (
            <button
              type="button"
              disabled={pending}
              onClick={() => dialogRef.current?.showModal()}
              className="btn-secondary text-[#8b2635] hover:border-[#8b2635] hover:bg-[#faf1f2]"
            >
              Cancelar reserva
            </button>
          )}
          {canConfirm && (
            <form action={formAction}>
              <input type="hidden" name="id" value={reservationId} />
              <input type="hidden" name="intent" value="confirm" />
              <button type="submit" disabled={pending} className="btn-primary">
                <span>{pending ? 'Confirmando…' : 'Confirmar reserva'}</span>
                {!pending && <span aria-hidden="true">→</span>}
              </button>
            </form>
          )}
          {canCheckIn && (
            <form action={formAction}>
              <input type="hidden" name="id" value={reservationId} />
              <input type="hidden" name="intent" value="checkin" />
              <button type="submit" disabled={pending} className="btn-primary">
                <span>{pending ? 'Registrando…' : 'Fazer check-in'}</span>
                {!pending && <span aria-hidden="true">→</span>}
              </button>
            </form>
          )}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className="m-auto w-full max-w-md rounded-[2px] border border-hairline bg-surface p-8 shadow-2xl backdrop:bg-obsidian/55 backdrop:backdrop-blur-[2px]"
      >
        <p className="eyebrow text-[#8b2635]">Confirmação obrigatória</p>
        <h2 className="heading-editorial mt-2 text-base">Cancelar esta reserva?</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          A reserva ficará como cancelada e não poderá mais ser alterada. Cancelamentos só são
          aceitos com pelo menos 4 horas de antecedência.
        </p>
        <form action={formAction} className="mt-8 flex justify-end gap-3 border-t border-hairline pt-5">
          <input type="hidden" name="id" value={reservationId} />
          <input type="hidden" name="intent" value="cancel" />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="btn-secondary"
          >
            Voltar
          </button>
          <button type="submit" disabled={pending} className="btn-danger">
            {pending ? 'Cancelando…' : 'Sim, cancelar'}
          </button>
        </form>
      </dialog>
    </div>
  );
}
