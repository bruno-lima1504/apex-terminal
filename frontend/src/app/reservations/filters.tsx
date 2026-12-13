import Link from 'next/link';
import { statusLabel } from '@/lib/format';
import { RESERVATION_STATUSES } from '@/lib/types';

/**
 * A plain GET form: submitting it writes the filters to the URL and the Server
 * Component re-renders. No client state or JavaScript needed, and filtered
 * views are shareable links.
 */
export function Filters({ status, date }: { status?: string; date?: string }) {
  return (
    <form
      method="get"
      className="surface-card flex flex-wrap items-end justify-between gap-6 px-6 py-5"
    >
      <div className="flex flex-wrap items-end gap-6">
        <label className="block w-48">
          <span className="eyebrow block">Status</span>
          <select name="status" defaultValue={status ?? ''} className="input mt-1">
            <option value="">Todos os status</option>
            {RESERVATION_STATUSES.map((value) => (
              <option key={value} value={value}>
                {statusLabel[value]}
              </option>
            ))}
          </select>
        </label>

        <label className="block w-48">
          <span className="eyebrow block">Data</span>
          <input type="date" name="date" defaultValue={date ?? ''} className="input mt-1" />
        </label>
      </div>

      <div className="flex items-center gap-3">
        {(status || date) && (
          <Link
            href="/reservations"
            className="px-2 py-2 text-xs font-medium tracking-[0.04em] text-muted transition-colors hover:text-ink"
          >
            Limpar
          </Link>
        )}
        <button type="submit" className="btn-secondary">
          Filtrar
        </button>
      </div>
    </form>
  );
}
