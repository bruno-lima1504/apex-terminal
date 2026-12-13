import { DomainError } from '@src/core/errors/domain-error.js';

export class SlotNotFoundError extends DomainError {
  readonly code = 'SLOT_NOT_FOUND';

  constructor(slotId: string) {
    super(`Slot "${slotId}" was not found.`);
  }
}
