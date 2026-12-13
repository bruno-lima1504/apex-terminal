import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import type {
  Passenger as PrismaPassenger,
  Reservation as PrismaReservation,
  Slot as PrismaSlot,
} from '@src/generated/prisma/client.js';
import { Reservation } from '@src/modules/reservations/domain/reservation/enterprise/entities/reservation.js';
import type { ReservationDetails } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-details.js';
import { SlotTime } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/slot-time.js';

type PrismaReservationWithRelations = PrismaReservation & {
  slot: PrismaSlot;
  passenger: PrismaPassenger;
};

export class PrismaReservationMapper {
  static toDomain(raw: PrismaReservation): Reservation {
    return Reservation.restore(
      {
        slotId: new UniqueEntityId(raw.slotId),
        passengerId: new UniqueEntityId(raw.passengerId),
        createdBy: new UniqueEntityId(raw.createdById),
        scheduledAt: SlotTime.restore(raw.scheduledAt),
        status: raw.status,
        createdAt: raw.createdAt,
      },
      new UniqueEntityId(raw.id),
    );
  }

  static toPrisma(reservation: Reservation) {
    return {
      id: reservation.id.toString(),
      slotId: reservation.slotId.toString(),
      passengerId: reservation.passengerId.toString(),
      createdById: reservation.createdBy.toString(),
      scheduledAt: reservation.scheduledAt.value,
      status: reservation.status,
      createdAt: reservation.createdAt,
    };
  }

  static toDetails(raw: PrismaReservationWithRelations): ReservationDetails {
    return {
      id: raw.id,
      status: raw.status,
      scheduledAt: raw.scheduledAt,
      createdAt: raw.createdAt,
      createdBy: raw.createdById,
      slot: { id: raw.slot.id, name: raw.slot.name, type: raw.slot.type },
      passenger: {
        id: raw.passenger.id,
        fullName: raw.passenger.fullName,
        category: raw.passenger.category,
      },
    };
  }
}
