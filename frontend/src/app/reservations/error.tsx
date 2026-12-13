'use client';

import { useRouter } from 'next/navigation';
import { startTransition } from 'react';

/**
 * Error boundary for /reservations/*. Must be a Client Component (Next.js
 * requirement). "Tentar novamente" refetches the Server Component data and
 * re-renders the segment.
 */
export default function ReservationsError({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter();

  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <div role="alert" className="surface-card mx-auto my-12 max-w-md px-8 py-14 text-center">
      <p className="eyebrow">Algo deu errado</p>
      <h1 className="heading-editorial mt-2 text-lg">Não foi possível carregar</h1>
      <p className="mt-3 text-sm text-muted">
        Verifique sua conexão e tente novamente. Se o problema continuar, o serviço pode estar
        temporariamente indisponível.
      </p>
      <button type="button" onClick={retry} className="btn-primary mt-7">
        Tentar novamente
      </button>
    </div>
  );
}
