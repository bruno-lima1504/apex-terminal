import { Injectable, Logger } from '@nestjs/common';
import Mediator from '@src/core/events/mediator.js';
import type { ReservationConfirmed } from '@src/modules/reservations/domain/reservation/enterprise/events/reservation-confirmed.event.js';

/**
 * Reacts to ReservationConfirmed. Only logs for now; this is where a real
 * notification (e-mail to the passenger, crew briefing...) would be plugged.
 */
@Injectable()
export class ReservationConfirmedHandler {
  private readonly logger = new Logger(ReservationConfirmedHandler.name);

  constructor(mediator: Mediator) {
    mediator.register('reservationConfirmed', (event: ReservationConfirmed) => {
      this.logger.log(
        `Reservation ${event.reservationId} confirmed by ${event.confirmedBy} ` +
          `for slot ${event.slotId} at ${event.scheduledAt.toISOString()}`,
      );
    });
  }
}
