import type { Slot } from '@src/modules/reservations/domain/reservation/enterprise/entities/slot.js';

export abstract class SlotsRepository {
  abstract findById(id: string): Promise<Slot | null>;
  abstract findMany(): Promise<Slot[]>;
}
