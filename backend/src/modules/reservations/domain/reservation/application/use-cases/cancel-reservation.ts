import type { Clock } from '@src/core/util/clock.js';
import { type Either, left, right } from '@src/core/either.js';
import type { Reservation } from '@src/modules/reservations/domain/reservation/enterprise/entities/reservation.js';
import type { CancellationWindowExpiredError } from '@src/modules/reservations/domain/reservation/enterprise/errors/cancellation-window-expired.error.js';
import type { InsufficientRoleError } from '@src/modules/reservations/domain/reservation/enterprise/errors/insufficient-role.error.js';
import type { InvalidStatusTransitionError } from '@src/modules/reservations/domain/reservation/enterprise/errors/invalid-status-transition.error.js';
import type { ReservationImmutableError } from '@src/modules/reservations/domain/reservation/enterprise/errors/reservation-immutable.error.js';
import { ReservationNotFoundError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/reservation-not-found.error.js';
import type { ReservationsRepository } from '@src/modules/reservations/domain/reservation/application/repositories/reservations-repository.js';
import type { Actor } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/actor.js';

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
