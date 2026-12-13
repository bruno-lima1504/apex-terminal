import type { Clock } from '@src/core/util/clock.js';
import { type Either, left, right } from '@src/core/either.js';
import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import { Reservation } from '@src/modules/reservations/domain/reservation/enterprise/entities/reservation.js';
import { PassengerNotFoundError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/passenger-not-found.error.js';
import { SlotAlreadyBookedError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/slot-already-booked.error.js';
import { SlotNotFoundError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/slot-not-found.error.js';
import { InsufficientRoleError } from '@src/modules/reservations/domain/reservation/enterprise/errors/insufficient-role.error.js';
import type { InvalidSlotTimeError } from '@src/modules/reservations/domain/reservation/enterprise/errors/invalid-slot-time.error.js';
import type { SlotUnavailableError } from '@src/modules/reservations/domain/reservation/enterprise/errors/slot-unavailable.error.js';
import type { PassengersRepository } from '@src/modules/reservations/domain/reservation/application/repositories/passengers-repository.js';
import type { ReservationsRepository } from '@src/modules/reservations/domain/reservation/application/repositories/reservations-repository.js';
import type { SlotsRepository } from '@src/modules/reservations/domain/reservation/application/repositories/slots-repository.js';
import type { Actor } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/actor.js';
import { SlotTime } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/slot-time.js';

export interface CreateReservationInput {
  actor: Actor;
  slotId: string;
  passengerId: string;
  scheduledAt: Date;
}

export type CreateReservationOutput = Either<
  | InsufficientRoleError
  | SlotNotFoundError
  | SlotUnavailableError
  | PassengerNotFoundError
  | InvalidSlotTimeError
  | SlotAlreadyBookedError,
  { reservation: Reservation }
>;

export class CreateReservation {
  constructor(
    private readonly reservationsRepository: ReservationsRepository,
    private readonly slotsRepository: SlotsRepository,
    private readonly passengersRepository: PassengersRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    input: CreateReservationInput,
  ): Promise<CreateReservationOutput> {
    if (!input.actor.canOperate()) {
      return left(new InsufficientRoleError('create'));
    }
    const now = this.clock.now();

    const slot = await this.slotsRepository.findById(input.slotId);
    if (!slot) return left(new SlotNotFoundError(input.slotId));

    const bookable = slot.ensureBookable();
    if (bookable.isLeft()) return left(bookable.value);

    const passenger = await this.passengersRepository.findById(
      input.passengerId,
    );
    if (!passenger) return left(new PassengerNotFoundError(input.passengerId));

    const scheduledAt = SlotTime.create(input.scheduledAt, now);
    if (scheduledAt.isLeft()) return left(scheduledAt.value);

    // Fail fast: a pending reservation for a slot that is already taken could
    // never be confirmed. The real guarantee is enforced on confirmation.
    const slotTaken = await this.reservationsRepository.existsActiveInSlot(
      input.slotId,
      scheduledAt.value.value,
    );
    if (slotTaken) {
      return left(
        new SlotAlreadyBookedError(input.slotId, scheduledAt.value.value),
      );
    }

    const reservation = Reservation.create(
      {
        slotId: slot.id,
        passengerId: passenger.id,
        createdBy: new UniqueEntityId(input.actor.userId),
        scheduledAt: scheduledAt.value,
      },
      now,
    );
    await this.reservationsRepository.create(reservation);

    return right({ reservation });
  }
}
