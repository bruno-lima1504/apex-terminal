import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import {
  Reservation,
  type ReservationProps,
} from '@src/modules/reservations/domain/reservation/enterprise/entities/reservation.js';
import { SlotTime } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/slot-time.js';

/** Builds a reservation in any status, as if loaded from the database. */
export function makeReservation(
  override: Partial<ReservationProps> = {},
  id?: UniqueEntityId,
): Reservation {
  return Reservation.restore(
    {
      slotId: new UniqueEntityId(),
      passengerId: new UniqueEntityId(),
      createdBy: new UniqueEntityId(),
      scheduledAt: SlotTime.restore(new Date('2030-01-11T14:00:00.000Z')),
      status: 'PENDING',
      createdAt: new Date('2030-01-01T09:00:00.000Z'),
      ...override,
    },
    id ?? new UniqueEntityId(),
  );
}
