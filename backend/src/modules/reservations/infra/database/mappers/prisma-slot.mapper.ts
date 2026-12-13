import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import type { Slot as PrismaSlot } from '@src/generated/prisma/client.js';
import { Slot } from '@src/modules/reservations/domain/reservation/enterprise/entities/slot.js';

export class PrismaSlotMapper {
  static toDomain(raw: PrismaSlot): Slot {
    return Slot.create(
      { name: raw.name, type: raw.type, active: raw.active },
      new UniqueEntityId(raw.id),
    );
  }
}
