import Link from 'next/link';

interface Props {
  page: number;
  totalPages: number;
  total: number;
  params: Record<string, string | undefined>;
}

export function Pagination({ page, totalPages, total, params }: Props) {
  const hrefFor = (target: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
    query.set('page', String(target));
    return `/reservations?${query}`;
  };

  return (
    <nav
      aria-label="Paginação"
      className="flex flex-wrap items-center justify-between gap-4 pt-1 text-xs tracking-[0.04em] text-muted tabular-nums"
    >
      <span>
        {total} reserva{total === 1 ? '' : 's'} · página {page} de {Math.max(totalPages, 1)}
      </span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className="btn-secondary">
            <span aria-hidden="true">←</span>
            <span>Anterior</span>
          </Link>
        ) : (
          <span className="btn-secondary pointer-events-none opacity-40">
            <span aria-hidden="true">←</span>
            <span>Anterior</span>
          </span>
        )}
        {page < totalPages ? (
          <Link href={hrefFor(page + 1)} className="btn-secondary">
            <span>Próxima</span>
            <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <span className="btn-secondary pointer-events-none opacity-40">
            <span>Próxima</span>
            <span aria-hidden="true">→</span>
          </span>
        )}
      </div>
    </nav>
  );
}
