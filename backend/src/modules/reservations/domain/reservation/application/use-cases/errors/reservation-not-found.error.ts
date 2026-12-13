import { DomainError } from '@src/core/errors/domain-error.js';

export class ReservationNotFoundError extends DomainError {
  readonly code = 'RESERVATION_NOT_FOUND';

  constructor(reservationId: string) {
    super(`Reservation "${reservationId}" was not found.`);
  }
}
