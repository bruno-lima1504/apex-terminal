import type { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import {
  Slot,
  SlotType,
} from '@src/modules/reservations/domain/reservation/enterprise/entities/slot.js';

export function makeSlot(
  override: Partial<{ name: string; type: SlotType; active: boolean }> = {},
  id?: UniqueEntityId,
): Slot {
  return Slot.create(
    {
      name: 'Sala VIP Atlântico',
      type: SlotType.VIP_LOUNGE,
      active: true,
      ...override,
    },
    id,
  );
}
