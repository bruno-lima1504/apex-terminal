import { type Either, left, right } from '@src/core/either.js';
import { ReservationNotFoundError } from '../errors/reservation-not-found.error.js';
import type { ReservationsRepository } from '../repositories/reservations-repository.js';
import type { ReservationDetails } from '../value-objects/reservation-details.js';

export class GetReservationDetails {
  constructor(
    private readonly reservationsRepository: ReservationsRepository,
  ) {}

  async execute(input: {
    reservationId: string;
  }): Promise<
    Either<ReservationNotFoundError, { reservation: ReservationDetails }>
  > {
    const reservation = await this.reservationsRepository.findDetailsById(
      input.reservationId,
    );
    if (!reservation)
      return left(new ReservationNotFoundError(input.reservationId));
    return right({ reservation });
  }
}
