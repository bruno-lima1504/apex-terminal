import Link from 'next/link';

export default function ReservationNotFound() {
  return (
    <div className="surface-card mx-auto my-12 max-w-md px-8 py-14 text-center">
      <p className="eyebrow">404</p>
      <h1 className="heading-editorial mt-2 text-lg">Reserva não encontrada</h1>
      <p className="mt-3 text-sm text-muted">
        O registro solicitado não existe ou não está mais disponível.
      </p>
      <Link href="/reservations" className="btn-secondary mt-7">
        <span aria-hidden="true">←</span>
        <span>Voltar para reservas</span>
      </Link>
    </div>
  );
}
