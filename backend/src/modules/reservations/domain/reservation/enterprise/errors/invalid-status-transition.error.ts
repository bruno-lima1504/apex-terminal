import { DomainError } from '@src/core/errors/domain-error.js';
import type { ReservationStatus } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-status.js';

export class InvalidStatusTransitionError extends DomainError {
  readonly code = 'INVALID_STATUS_TRANSITION';

  constructor(from: ReservationStatus, to: ReservationStatus) {
    super(`A ${from} reservation cannot become ${to}.`);
  }
}
