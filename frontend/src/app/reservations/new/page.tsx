import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { errorMessage } from '@/lib/errors';
import { listPassengers, listSlots } from '@/lib/reservations';
import { canOperate, getSession } from '@/lib/session';
import type { ApiError } from '@/lib/types';
import { ReservationForm } from './reservation-form';

export const metadata: Metadata = { title: 'Nova reserva' };

/** Server Component: loads the options; only the form itself runs in the browser. */
export default async function NewReservationPage() {
  // VIEWER is read-only; the API would answer 403 anyway.
  if (!canOperate(await getSession())) redirect('/reservations');

  const [slots, passengers] = await Promise.all([listSlots(), listPassengers()]);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <Link
          href="/reservations"
          className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
        >
          <span aria-hidden="true">←</span>
          <span>Voltar para reservas</span>
        </Link>

        <div className="mt-5 border-b border-hairline pb-6">
          <p className="eyebrow">Agendamento de Slot</p>
          <h1 className="heading-editorial mt-2 text-2xl">Nova Reserva</h1>
          <p className="mt-2 text-sm text-muted">
            Reserve salas privativas, hangares, portões de embarque ou serviços de solo.
          </p>
        </div>
      </div>

      {!slots.ok ? (
        <LoadError error={slots.error} />
      ) : !passengers.ok ? (
        <LoadError error={passengers.error} />
      ) : (
        <div className="surface-card overflow-hidden">
          <div className="flex items-center border-b border-hairline px-8">
            <span className="relative py-4 text-xs font-medium tracking-[0.04em] text-ink">
              Dados da solicitação
              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-obsidian" />
            </span>
          </div>

          <div className="p-8 sm:p-10">
            <ReservationForm slots={slots.data} passengers={passengers.data} />
          </div>
        </div>
      )}
    </div>
  );
}

function LoadError({ error }: { error: ApiError }) {
  return (
    <p role="alert" className="alert-error">
      Não foi possível carregar recursos e passageiros: {errorMessage(error)}
    </p>
  );
}
