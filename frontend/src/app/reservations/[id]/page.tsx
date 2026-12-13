import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StatusBadge } from '@/components/status-badge';
import { errorMessage } from '@/lib/errors';
import { categoryLabel, formatDateTime, slotTypeLabel, statusLabel } from '@/lib/format';
import { getReservation } from '@/lib/reservations';
import { canOperate, getSession } from '@/lib/session';
import type { ReservationStatus } from '@/lib/types';
import { ReservationActions } from './reservation-actions';

type Props = { params: Promise<{ id: string }> };

const LIFECYCLE_STEPS: ReservationStatus[] = ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'COMPLETED'];

// getReservation is wrapped in cache(): this and the page share one request.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await getReservation((await params).id);
  return { title: result.ok ? `Reserva de ${result.data.passenger.fullName}` : 'Reserva' };
}

export default async function ReservationPage({ params }: Props) {
  const { id } = await params;
  const [result, session] = await Promise.all([getReservation(id), getSession()]);

  if (!result.ok) {
    if (result.error.status === 404 || result.error.status === 400) notFound();
    return (
      <p role="alert" className="alert-error">
        {errorMessage(result.error)}
      </p>
    );
  }

  const reservation = result.data;
  // Mirrors the API rules; the API enforces them regardless of what is shown.
  const isOperator = canOperate(session);
  const isCreator = session?.userId === reservation.createdBy;
  const activeStep = LIFECYCLE_STEPS.indexOf(reservation.status);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Link
        href="/reservations"
        className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
      >
        <span aria-hidden="true">←</span>
        <span>Voltar para reservas</span>
      </Link>

      <div className="surface-card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline px-8 py-7">
          <div>
            <p className="eyebrow">{categoryLabel[reservation.passenger.category]}</p>
            <h1 className="mt-2 text-2xl font-light tracking-[0.04em] text-ink">
              {reservation.passenger.fullName}
            </h1>
          </div>
          <StatusBadge status={reservation.status} />
        </div>

        <div className="border-b border-hairline bg-[#faf8f6] px-8 py-5">
          {reservation.status === 'CANCELLED' ? (
            <p className="text-xs tracking-[0.04em] text-muted">
              Esta reserva foi cancelada e não permite novas alterações.
            </p>
          ) : (
            <ol
              aria-label="Ciclo de vida da reserva"
              className="grid grid-cols-2 gap-4 sm:grid-cols-4"
            >
              {LIFECYCLE_STEPS.map((step, index) => {
                const reached = index <= activeStep;
                const current = index === activeStep;
                return (
                  <li key={step} className="space-y-2">
                    <div
                      className={`h-[2px] w-full ${reached ? 'bg-obsidian' : 'bg-[#dfd8cf]'}`}
                      aria-hidden="true"
                    />
                    <span
                      className={`block text-[11px] uppercase tracking-[0.14em] ${
                        current
                          ? 'font-semibold text-ink'
                          : reached
                            ? 'font-medium text-muted'
                            : 'text-subtle'
                      }`}
                    >
                      {statusLabel[step]}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <dl className="grid grid-cols-1 gap-x-8 gap-y-6 px-8 py-8 text-sm sm:grid-cols-2">
          <div>
            <dt className="eyebrow">Horário reservado</dt>
            <dd className="mt-1.5 font-medium text-ink tabular-nums">
              {formatDateTime(reservation.scheduledAt)}
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Recurso</dt>
            <dd className="mt-1.5 font-medium text-ink">
              {reservation.slot.name}
              <span className="ml-1.5 font-normal text-muted">
                · {slotTypeLabel[reservation.slot.type]}
              </span>
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Criada em</dt>
            <dd className="mt-1.5 text-muted tabular-nums">
              {formatDateTime(reservation.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Código da reserva</dt>
            <dd className="mt-1.5 break-all font-mono text-xs text-muted">{reservation.id}</dd>
          </div>
        </dl>
      </div>

      {(isOperator || isCreator) && (
        <ReservationActions
          reservationId={reservation.id}
          status={reservation.status}
          canOperate={isOperator}
          canCancel={isOperator || isCreator}
        />
      )}
    </div>
  );
}
