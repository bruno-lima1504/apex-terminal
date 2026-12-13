import type { Metadata } from 'next';
import Link from 'next/link';
import { StatusBadge } from '@/components/status-badge';
import { errorMessage, isTransient } from '@/lib/errors';
import { categoryLabel, formatDateTime, slotTypeLabel } from '@/lib/format';
import { listReservations } from '@/lib/reservations';
import { canOperate, getSession } from '@/lib/session';
import { Filters } from './filters';
import { Pagination } from './pagination';

export const metadata: Metadata = { title: 'Reservas' };

interface SearchParams {
  status?: string;
  date?: string;
  page?: string;
}

/** Server Component: reads filters from the URL and fetches on the server. */
export default async function ReservationsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { status, date, page } = await searchParams;
  const currentPage = Math.max(Number(page) || 1, 1);
  const [result, session] = await Promise.all([
    listReservations({ status, date, page: currentPage }),
    getSession(),
  ]);
  if (!result.ok && isTransient(result.error)) throw new Error(errorMessage(result.error));
  // VIEWER is read-only: no way into the creation form.
  const canCreate = canOperate(session);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-5 border-b border-hairline pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Operações do Terminal</p>
          <h1 className="heading-editorial mt-2 text-2xl sm:text-[26px]">Reservas</h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            Gestão de slots de embarque, salas privativas, hangares e serviços de solo.
          </p>
        </div>

        {canCreate && (

          <Link href="/reservations/new" className="btn-primary self-start sm:self-auto">
            <span>Nova reserva</span>
            <span aria-hidden="true">→</span>
          </Link>

        )}
      </div>

      <Filters status={status} date={date} />

      {!result.ok ? (
        <p role="alert" className="alert-error">
          Não foi possível carregar as reservas: {errorMessage(result.error)}
        </p>
      ) : result.data.items.length === 0 ? (
        <div className="surface-card px-6 py-16 text-center">
          <p className="eyebrow">Sem registros</p>
          <p className="mt-2 text-sm text-muted">
            Nenhuma reserva encontrada para os filtros selecionados.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {(status || date) && (
              <Link href="/reservations" className="btn-secondary">
                Limpar filtros
              </Link>
            )}
            {canCreate && (
              <Link href="/reservations/new" className="btn-primary">
                <span>Criar reserva</span>
                <span aria-hidden="true">→</span>
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="surface-card overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-hairline bg-[#faf8f6] text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
                <tr>
                  <th className="px-6 py-4 font-medium">Horário</th>
                  <th className="px-6 py-4 font-medium">Recurso</th>
                  <th className="px-6 py-4 font-medium">Passageiro</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 text-right font-medium">
                    <span className="sr-only">Detalhes</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {result.data.items.map((reservation) => (
                  <tr
                    key={reservation.id}
                    className="group transition-colors hover:bg-[#faf8f5]"
                  >
                    <td className="px-6 py-4 whitespace-nowrap tabular-nums">
                      <Link
                        href={`/reservations/${reservation.id}`}
                        className="font-medium text-ink transition-colors group-hover:text-accent"
                      >
                        {formatDateTime(reservation.scheduledAt)}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-medium text-ink">{reservation.slot.name}</span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {slotTypeLabel[reservation.slot.type]}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-ink">{reservation.passenger.fullName}</span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {categoryLabel[reservation.passenger.category]}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={reservation.status} />
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <Link
                        href={`/reservations/${reservation.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium tracking-[0.04em] text-muted transition-colors group-hover:text-ink"
                      >
                        <span>Detalhes</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={result.data.page}
            totalPages={result.data.totalPages}
            total={result.data.total}
            params={{ status, date }}
          />
        </>
      )}
    </div>
  );
}
