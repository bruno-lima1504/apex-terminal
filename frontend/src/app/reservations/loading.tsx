import { Skeleton } from '@/components/skeleton';

/** Streamed instantly while the list (or the form's options) load on the server. */
export default function ReservationsLoading() {
  return (
    <div role="status" aria-label="Carregando" className="space-y-8">
      <div className="space-y-3 border-b border-hairline pb-7">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-7 w-56" />
      </div>
      <div className="surface-card divide-y divide-hairline">
        {Array.from({ length: 6 }, (_, row) => (
          <div key={row} className="grid grid-cols-4 gap-6 px-6 py-5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-5 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
