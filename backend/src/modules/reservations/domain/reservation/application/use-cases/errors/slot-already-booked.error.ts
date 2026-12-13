import { DomainError } from '@src/core/errors/domain-error.js';

export class SlotAlreadyBookedError extends DomainError {
  readonly code = 'SLOT_ALREADY_BOOKED';

  constructor(slotId: string, scheduledAt: Date) {
    super(
      `Slot "${slotId}" already has a confirmed reservation at ${scheduledAt.toISOString()}.`,
    );
  }
}
