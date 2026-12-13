import type { Slot } from '@src/modules/reservations/domain/reservation/enterprise/entities/slot.js';
import { SlotsRepository } from '@src/modules/reservations/domain/reservation/application/repositories/slots-repository.js';

export class InMemorySlotsRepository extends SlotsRepository {
  items: Slot[] = [];

  async findById(id: string): Promise<Slot | null> {
    return this.items.find((slot) => slot.id.toString() === id) ?? null;
  }

  async findMany(): Promise<Slot[]> {
    return [...this.items];
  }
}
