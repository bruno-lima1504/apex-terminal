import { DomainError } from '@src/core/errors/domain-error.js';
import type { ReservationStatus } from '../value-objects/reservation-status.js';

export class ReservationImmutableError extends DomainError {
  readonly code = 'RESERVATION_IMMUTABLE';

  constructor(status: ReservationStatus) {
    super(`A ${status} reservation can no longer be changed.`);
  }
}
