import { type Either, left, right } from '@src/core/either.js';
import type Mediator from '@src/core/events/mediator.js';
import type { Reservation } from '../entities/reservation.js';
import type { InsufficientRoleError } from '../errors/insufficient-role.error.js';
import type { InvalidStatusTransitionError } from '../errors/invalid-status-transition.error.js';
import type { ReservationImmutableError } from '../errors/reservation-immutable.error.js';
import { ReservationNotFoundError } from '../errors/reservation-not-found.error.js';
import { SlotAlreadyBookedError } from '../errors/slot-already-booked.error.js';
import type { ReservationsRepository } from '../repositories/reservations-repository.js';
import type { Actor } from '../value-objects/actor.js';

export interface ConfirmReservationInput {
  actor: Actor;
  reservationId: string;
}

export type ConfirmReservationOutput = Either<
  | ReservationNotFoundError
  | ReservationImmutableError
  | InsufficientRoleError
  | InvalidStatusTransitionError
  | SlotAlreadyBookedError,
  { reservation: Reservation }
>;

export class ConfirmReservation {
  constructor(
    private readonly reservationsRepository: ReservationsRepository,
    private readonly mediator: Mediator,
  ) {}

  async execute(
    input: ConfirmReservationInput,
  ): Promise<ConfirmReservationOutput> {
    const reservation = await this.reservationsRepository.findById(
      input.reservationId,
    );
    if (!reservation)
      return left(new ReservationNotFoundError(input.reservationId));

    const confirmed = reservation.confirm(input.actor);
    if (confirmed.isLeft()) return left(confirmed.value);

    const slotId = reservation.slotId.toString();
    const scheduledAt = reservation.scheduledAt.value;

    if (
      await this.reservationsRepository.existsActiveInSlot(slotId, scheduledAt)
    ) {
      return left(new SlotAlreadyBookedError(slotId, scheduledAt));
    }

    try {
      await this.reservationsRepository.save(reservation);
    } catch (error) {
      // A parallel confirmation won the race between the check above and
      // this write; the database unique index rejected ours.
      if (error instanceof SlotAlreadyBookedError) return left(error);
      throw error;
    }

    // Events are published only after the change is persisted, so nothing
    // announces a confirmation the database refused.
    for (const event of reservation.getEvents()) {
      await this.mediator.notifyAll(event);
    }

    return right({ reservation });
  }
}
