import type { Clock } from '@src/core/util/clock.js';
import { type Either, left, right } from '@src/core/either.js';
import type { Reservation } from '../entities/reservation.js';
import type { CancellationWindowExpiredError } from '../errors/cancellation-window-expired.error.js';
import type { InsufficientRoleError } from '../errors/insufficient-role.error.js';
import type { InvalidStatusTransitionError } from '../errors/invalid-status-transition.error.js';
import type { ReservationImmutableError } from '../errors/reservation-immutable.error.js';
import { ReservationNotFoundError } from '../errors/reservation-not-found.error.js';
import type { ReservationsRepository } from '../repositories/reservations-repository.js';
import type { Actor } from '../value-objects/actor.js';

export interface CancelReservationInput {
  actor: Actor;
  reservationId: string;
}

export type CancelReservationOutput = Either<
  | ReservationNotFoundError
  | ReservationImmutableError
  | InsufficientRoleError
  | InvalidStatusTransitionError
  | CancellationWindowExpiredError,
  { reservation: Reservation }
>;

export class CancelReservation {
  constructor(
    private readonly reservationsRepository: ReservationsRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    input: CancelReservationInput,
  ): Promise<CancelReservationOutput> {
    const reservation = await this.reservationsRepository.findById(
      input.reservationId,
    );
    if (!reservation)
      return left(new ReservationNotFoundError(input.reservationId));

    const cancelled = reservation.cancel(input.actor, this.clock.now());
    if (cancelled.isLeft()) return left(cancelled.value);

    await this.reservationsRepository.save(reservation);
    return right({ reservation });
  }
}
