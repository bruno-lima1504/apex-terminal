import { type Either, left, right } from '@src/core/either.js';
import { ReservationNotFoundError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/reservation-not-found.error.js';
import type { ReservationsRepository } from '@src/modules/reservations/domain/reservation/application/repositories/reservations-repository.js';
import type { ReservationDetails } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-details.js';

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
