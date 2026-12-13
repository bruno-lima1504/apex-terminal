import type { Slot } from '../entities/slot.js';

export abstract class SlotsRepository {
  abstract findById(id: string): Promise<Slot | null>;
  abstract findMany(): Promise<Slot[]>;
}
