import { DomainError } from '@src/core/errors/domain-error.js';

export class SlotUnavailableError extends DomainError {
  readonly code = 'SLOT_UNAVAILABLE';

  constructor(slotId: string) {
    super(`Slot "${slotId}" is not available for booking.`);
  }
}
