import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import type { Passenger as PrismaPassenger } from '@src/generated/prisma/client.js';
import { Passenger } from '@src/modules/reservations/domain/reservation/enterprise/entities/passenger.js';

export class PrismaPassengerMapper {
  static toDomain(raw: PrismaPassenger): Passenger {
    return Passenger.create(
      {
        fullName: raw.fullName,
        document: raw.document,
        category: raw.category,
      },
      new UniqueEntityId(raw.id),
    );
  }
}
