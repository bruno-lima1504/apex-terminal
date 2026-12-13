import { statusLabel } from '@/lib/format';
import type { ReservationStatus } from '@/lib/types';

const styles: Record<ReservationStatus, { badge: string; dot: string }> = {
  PENDING: {
    badge: 'border-[#e7d8bc] bg-[#fbf7ee] text-[#7c5c26]',
    dot: 'bg-[#b68938]',
  },
  CONFIRMED: {
    badge: 'border-[#d4deec] bg-[#f2f5fa] text-[#1e3a63]',
    dot: 'bg-[#2a5087]',
  },
  CHECKED_IN: {
    badge: 'border-[#dbd4e8] bg-[#f5f3f9] text-[#4b3869]',
    dot: 'bg-[#695092]',
  },
  COMPLETED: {
    badge: 'border-[#cde0d6] bg-[#f1f7f4] text-[#1e503b]',
    dot: 'bg-[#2b6d51]',
  },
  CANCELLED: {
    badge: 'border-[#e2dcd4] bg-[#f3f0ec] text-[#7a7168] line-through',
    dot: 'bg-[#a39a90]',
  },
};

export function StatusBadge({ status }: { status: ReservationStatus }) {
  const style = styles[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.08em] ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {statusLabel[status]}
    </span>
  );
}
