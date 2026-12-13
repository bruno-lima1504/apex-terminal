import {
  type Passenger,
  PassengerCategory,
} from '@src/modules/reservations/domain/reservation/enterprise/entities/passenger.js';
import {
  type Slot,
  SlotType,
} from '@src/modules/reservations/domain/reservation/enterprise/entities/slot.js';
import { z } from 'zod';

export const slotResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(SlotType),
  active: z.boolean(),
});

export const passengerResponseSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  document: z.string(),
  category: z.enum(PassengerCategory),
});

export class CatalogPresenter {
  static slotToHTTP(slot: Slot): z.infer<typeof slotResponseSchema> {
    return {
      id: slot.id.toString(),
      name: slot.name,
      type: slot.type,
      active: slot.active,
    };
  }

  static passengerToHTTP(
    passenger: Passenger,
  ): z.infer<typeof passengerResponseSchema> {
    return {
      id: passenger.id.toString(),
      fullName: passenger.fullName,
      document: passenger.document,
      category: passenger.category,
    };
  }
}
