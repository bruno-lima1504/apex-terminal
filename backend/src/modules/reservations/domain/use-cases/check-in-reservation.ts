import { type Either, left, right } from '@src/core/either.js';
import type { Reservation } from '../entities/reservation.js';
import type { InsufficientRoleError } from '../errors/insufficient-role.error.js';
import type { InvalidStatusTransitionError } from '../errors/invalid-status-transition.error.js';
import type { ReservationImmutableError } from '../errors/reservation-immutable.error.js';
import { ReservationNotFoundError } from '../errors/reservation-not-found.error.js';
import type { ReservationsRepository } from '../repositories/reservations-repository.js';
import type { Actor } from '../value-objects/actor.js';

export interface CheckInReservationInput {
  actor: Actor;
  reservationId: string;
}

export type CheckInReservationOutput = Either<
  | ReservationNotFoundError
  | ReservationImmutableError
  | InsufficientRoleError
  | InvalidStatusTransitionError,
  { reservation: Reservation }
>;

export class CheckInReservation {
  constructor(
    private readonly reservationsRepository: ReservationsRepository,
  ) {}

  async execute(
    input: CheckInReservationInput,
  ): Promise<CheckInReservationOutput> {
    const reservation = await this.reservationsRepository.findById(
      input.reservationId,
    );
    if (!reservation)
      return left(new ReservationNotFoundError(input.reservationId));

    const checkedIn = reservation.checkIn(input.actor);
    if (checkedIn.isLeft()) return left(checkedIn.value);

    await this.reservationsRepository.save(reservation);
    return right({ reservation });
  }
}
