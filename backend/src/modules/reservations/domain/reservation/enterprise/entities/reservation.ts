import { type Either, left, right } from '@src/core/either.js';
import { Entity } from '@src/core/entities/entity.js';
import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import type DomainEvent from '@src/core/events/domain-event.js';
import { CancellationWindowExpiredError } from '@src/modules/reservations/domain/reservation/enterprise/errors/cancellation-window-expired.error.js';
import { InsufficientRoleError } from '@src/modules/reservations/domain/reservation/enterprise/errors/insufficient-role.error.js';
import { InvalidStatusTransitionError } from '@src/modules/reservations/domain/reservation/enterprise/errors/invalid-status-transition.error.js';
import { ReservationImmutableError } from '@src/modules/reservations/domain/reservation/enterprise/errors/reservation-immutable.error.js';
import { ReservationConfirmed } from '@src/modules/reservations/domain/reservation/enterprise/events/reservation-confirmed.event.js';
import type { Actor } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/actor.js';
import {
  ACTIVE_STATUSES,
  canTransition,
  isFinal,
  ReservationStatus,
} from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-status.js';
import type { SlotTime } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/slot-time.js';

export interface ReservationProps {
  slotId: UniqueEntityId;
  passengerId: UniqueEntityId;
  createdBy: UniqueEntityId;
  scheduledAt: SlotTime;
  status: ReservationStatus;
  createdAt: Date;
}

type CreateReservationProps = Omit<ReservationProps, 'status' | 'createdAt'>;

/**
 * Aggregate root of the module. Every status change goes through one of its
 * methods, which enforce the lifecycle and the business rules and return an
 * Either instead of throwing.
 */
export class Reservation extends Entity<ReservationProps> {
  static readonly MINIMUM_CANCELLATION_NOTICE_HOURS = 4;

  private readonly events: DomainEvent[] = [];

  static create(props: CreateReservationProps, now: Date): Reservation {
    return new Reservation({
      ...props,
      status: ReservationStatus.PENDING,
      createdAt: now,
    });
  }

  /** Rebuilds a reservation loaded from persistence. */
  static restore(props: ReservationProps, id: UniqueEntityId): Reservation {
    return new Reservation(props, id);
  }

  get slotId(): UniqueEntityId {
    return this.props.slotId;
  }

  get passengerId(): UniqueEntityId {
    return this.props.passengerId;
  }

  get createdBy(): UniqueEntityId {
    return this.props.createdBy;
  }

  get scheduledAt(): SlotTime {
    return this.props.scheduledAt;
  }

  get status(): ReservationStatus {
    return this.props.status;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  /** Whether this reservation occupies its slot. */
  isActive(): boolean {
    return ACTIVE_STATUSES.includes(this.props.status);
  }

  getEvents(): readonly DomainEvent[] {
    return [...this.events];
  }

  confirm(
    actor: Actor,
  ): Either<
    | ReservationImmutableError
    | InsufficientRoleError
    | InvalidStatusTransitionError,
    void
  > {
    const mutable = this.ensureMutable();
    if (mutable.isLeft()) return mutable;
    if (!actor.canOperate()) {
      return left(new InsufficientRoleError('confirm'));
    }
    const transition = this.transitionTo(ReservationStatus.CONFIRMED);
    if (transition.isLeft()) return transition;

    this.events.push(
      new ReservationConfirmed(
        this.id.toString(),
        this.props.slotId.toString(),
        this.props.scheduledAt.value,
        actor.userId,
      ),
    );
    return right(undefined);
  }

  checkIn(
    actor: Actor,
  ): Either<
    | ReservationImmutableError
    | InsufficientRoleError
    | InvalidStatusTransitionError,
    void
  > {
    const mutable = this.ensureMutable();
    if (mutable.isLeft()) return mutable;
    if (!actor.canOperate()) {
      return left(new InsufficientRoleError('check in'));
    }
    return this.transitionTo(ReservationStatus.CHECKED_IN);
  }

  complete(): Either<
    ReservationImmutableError | InvalidStatusTransitionError,
    void
  > {
    return this.transitionTo(ReservationStatus.COMPLETED);
  }

  /**
   * The creator of the reservation or a terminal operator can cancel it, as
   * long as it starts at least 4 hours from now.
   */
  cancel(
    actor: Actor,
    now: Date,
  ): Either<
    | ReservationImmutableError
    | InsufficientRoleError
    | InvalidStatusTransitionError
    | CancellationWindowExpiredError,
    void
  > {
    const mutable = this.ensureMutable();
    if (mutable.isLeft()) return mutable;
    const isCreator = this.props.createdBy.toString() === actor.userId;
    if (!isCreator && !actor.canOperate()) {
      return left(new InsufficientRoleError('cancel'));
    }
    if (!canTransition(this.props.status, ReservationStatus.CANCELLED)) {
      return left(
        new InvalidStatusTransitionError(
          this.props.status,
          ReservationStatus.CANCELLED,
        ),
      );
    }
    if (
      this.props.scheduledAt.hoursUntil(now) <
      Reservation.MINIMUM_CANCELLATION_NOTICE_HOURS
    ) {
      return left(
        new CancellationWindowExpiredError(
          Reservation.MINIMUM_CANCELLATION_NOTICE_HOURS,
        ),
      );
    }
    this.props.status = ReservationStatus.CANCELLED;
    return right(undefined);
  }

  /** COMPLETED and CANCELLED reservations reject any change. */
  private ensureMutable(): Either<ReservationImmutableError, void> {
    if (isFinal(this.props.status)) {
      return left(new ReservationImmutableError(this.props.status));
    }
    return right(undefined);
  }

  private transitionTo(
    next: ReservationStatus,
  ): Either<ReservationImmutableError | InvalidStatusTransitionError, void> {
    const mutable = this.ensureMutable();
    if (mutable.isLeft()) return mutable;
    if (!canTransition(this.props.status, next)) {
      return left(new InvalidStatusTransitionError(this.props.status, next));
    }
    this.props.status = next;
    return right(undefined);
  }
}
