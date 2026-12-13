import { type Either, right } from '@src/core/either.js';
import type { Slot } from '../entities/slot.js';
import type { SlotsRepository } from '../repositories/slots-repository.js';

export class ListSlots {
  constructor(private readonly slotsRepository: SlotsRepository) {}

  async execute(): Promise<Either<never, { slots: Slot[] }>> {
    return right({ slots: await this.slotsRepository.findMany() });
  }
}
