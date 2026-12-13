import { Skeleton } from '@/components/skeleton';

export default function ReservationLoading() {
  return (
    <div role="status" aria-label="Carregando" className="mx-auto max-w-3xl space-y-8">
      <Skeleton className="h-3 w-40" />
      <div className="surface-card space-y-8 px-8 py-8">
        <div className="space-y-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-7 w-64" />
        </div>
        <div className="grid grid-cols-2 gap-6">
          {Array.from({ length: 4 }, (_, item) => (
            <div key={item} className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-4 w-40" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
