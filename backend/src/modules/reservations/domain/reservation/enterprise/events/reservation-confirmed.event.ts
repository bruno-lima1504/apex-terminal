import type DomainEvent from '@src/core/events/domain-event.js';

export class ReservationConfirmed implements DomainEvent {
  readonly eventName = 'reservationConfirmed';

  constructor(
    readonly reservationId: string,
    readonly slotId: string,
    readonly scheduledAt: Date,
    readonly confirmedBy: string,
  ) {}
}
