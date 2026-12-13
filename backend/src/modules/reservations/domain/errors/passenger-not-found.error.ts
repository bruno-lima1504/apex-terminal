import { DomainError } from '@src/core/errors/domain-error.js';

export class PassengerNotFoundError extends DomainError {
  readonly code = 'PASSENGER_NOT_FOUND';

  constructor(passengerId: string) {
    super(`Passenger "${passengerId}" was not found.`);
  }
}
