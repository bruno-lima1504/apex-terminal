import type { Reservation } from '@src/modules/reservations/domain/reservation/enterprise/entities/reservation.js';
import type { ReservationDetails } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-details.js';
import type { ReservationStatus } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-status.js';

export interface ReservationFilters {
  status?: ReservationStatus;
  slotId?: string;
  /** Inclusive start / exclusive end of the period being listed. */
  scheduledFrom?: Date;
  scheduledUntil?: Date;
}

export interface Pagination {
  page: number;
  perPage: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
}

export abstract class ReservationsRepository {
  abstract findById(id: string): Promise<Reservation | null>;

  abstract findDetailsById(id: string): Promise<ReservationDetails | null>;

  abstract findManyDetails(
    filters: ReservationFilters,
    pagination: Pagination,
  ): Promise<Paginated<ReservationDetails>>;

  /** Whether another reservation already occupies the slot at this time. */
  abstract existsActiveInSlot(
    slotId: string,
    scheduledAt: Date,
  ): Promise<boolean>;

  abstract create(reservation: Reservation): Promise<void>;

  /**
   * Persists a change to an existing reservation.
   *
   * Rejects with `SlotAlreadyBookedError` when the storage refuses a second
   * active reservation for the same slot and time. This is the guarantee
   * against concurrent confirmations: the check in the use case alone cannot
   * see a confirmation committed by a parallel request.
   */
  abstract save(reservation: Reservation): Promise<void>;
}
