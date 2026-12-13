import { DomainError } from '@src/core/errors/domain-error.js';

export class InvalidSlotTimeError extends DomainError {
  readonly code = 'INVALID_SLOT_TIME';
}
