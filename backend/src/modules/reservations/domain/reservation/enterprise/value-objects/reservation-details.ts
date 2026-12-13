import type { PassengerCategory } from '@src/modules/reservations/domain/reservation/enterprise/entities/passenger.js';
import type { SlotType } from '@src/modules/reservations/domain/reservation/enterprise/entities/slot.js';
import type { ReservationStatus } from './reservation-status.js';

/**
 * Read model for listing and detail screens: the reservation together with
 * the slot and passenger it references, assembled by the repository in a
 * single query instead of N+1 lookups.
 */
export interface ReservationDetails {
  id: string;
  status: ReservationStatus;
  scheduledAt: Date;
  createdAt: Date;
  createdBy: string;
  slot: { id: string; name: string; type: SlotType };
  passenger: { id: string; fullName: string; category: PassengerCategory };
}
