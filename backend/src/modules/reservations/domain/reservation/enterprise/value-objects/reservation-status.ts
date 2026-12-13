export const ReservationStatus = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  CHECKED_IN: 'CHECKED_IN',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export type ReservationStatus =
  (typeof ReservationStatus)[keyof typeof ReservationStatus];

/** The lifecycle: PENDING → CONFIRMED → CHECKED_IN → COMPLETED, or CANCELLED. */
const allowedTransitions: Record<ReservationStatus, ReservationStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['CHECKED_IN', 'CANCELLED'],
  CHECKED_IN: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransition(
  from: ReservationStatus,
  to: ReservationStatus,
): boolean {
  return allowedTransitions[from].includes(to);
}

/** Final statuses: the reservation is immutable once it reaches one. */
export function isFinal(status: ReservationStatus): boolean {
  return status === 'COMPLETED' || status === 'CANCELLED';
}

/** Statuses that occupy the slot (only one per slot + time is allowed). */
export const ACTIVE_STATUSES: readonly ReservationStatus[] = [
  'CONFIRMED',
  'CHECKED_IN',
];
