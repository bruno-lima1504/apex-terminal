import { describe, expect, test } from 'vitest';
import { adminActor, agentActor, viewerActor } from '@test/factories/actors.js';
import { makeReservation } from '@test/factories/make-reservation.js';
import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import { CancellationWindowExpiredError } from '@src/modules/reservations/domain/reservation/enterprise/errors/cancellation-window-expired.error.js';
import { InsufficientRoleError } from '@src/modules/reservations/domain/reservation/enterprise/errors/insufficient-role.error.js';
import { InvalidStatusTransitionError } from '@src/modules/reservations/domain/reservation/enterprise/errors/invalid-status-transition.error.js';
import { ReservationImmutableError } from '@src/modules/reservations/domain/reservation/enterprise/errors/reservation-immutable.error.js';
import { ReservationConfirmed } from '@src/modules/reservations/domain/reservation/enterprise/events/reservation-confirmed.event.js';
import { SlotTime } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/slot-time.js';
import { Reservation } from './reservation.js';

const now = new Date('2030-01-10T10:00:00.000Z');

describe('Reservation', () => {
  test('starts as PENDING when created', () => {
    const reservation = Reservation.create(
      {
        slotId: new UniqueEntityId(),
        passengerId: new UniqueEntityId(),
        createdBy: new UniqueEntityId(),
        scheduledAt: SlotTime.restore(new Date('2030-01-11T14:00:00.000Z')),
      },
      now,
    );

    expect(reservation.status).toBe('PENDING');
    expect(reservation.getEvents()).toHaveLength(0);
  });

  describe('confirm', () => {
    test('moves a pending reservation to CONFIRMED and records ReservationConfirmed', () => {
      const reservation = makeReservation();

      const result = reservation.confirm(agentActor('agent-1'));

      expect(result.isRight()).toBe(true);
      expect(reservation.status).toBe('CONFIRMED');
      const [event] = reservation.getEvents();
      expect(event).toBeInstanceOf(ReservationConfirmed);
      expect(event).toMatchObject({
        eventName: 'reservationConfirmed',
        reservationId: reservation.id.toString(),
        confirmedBy: 'agent-1',
      });
    });

    test('allows ADMIN to confirm', () => {
      const reservation = makeReservation();

      expect(reservation.confirm(adminActor()).isRight()).toBe(true);
    });

    test('refuses a VIEWER and keeps the reservation untouched', () => {
      const reservation = makeReservation();

      const result = reservation.confirm(viewerActor());

      expect(result.value).toBeInstanceOf(InsufficientRoleError);
      expect(reservation.status).toBe('PENDING');
      expect(reservation.getEvents()).toHaveLength(0);
    });

    test('refuses a reservation that is already checked in', () => {
      const reservation = makeReservation({ status: 'CHECKED_IN' });

      expect(reservation.confirm(agentActor()).value).toBeInstanceOf(
        InvalidStatusTransitionError,
      );
    });
  });

  describe('checkIn', () => {
    test('moves a confirmed reservation to CHECKED_IN', () => {
      const reservation = makeReservation({ status: 'CONFIRMED' });

      expect(reservation.checkIn(agentActor()).isRight()).toBe(true);
      expect(reservation.status).toBe('CHECKED_IN');
    });

    test('refuses a VIEWER', () => {
      const reservation = makeReservation({ status: 'CONFIRMED' });

      expect(reservation.checkIn(viewerActor()).value).toBeInstanceOf(
        InsufficientRoleError,
      );
      expect(reservation.status).toBe('CONFIRMED');
    });

    test('refuses a reservation that was never confirmed', () => {
      const reservation = makeReservation({ status: 'PENDING' });

      expect(reservation.checkIn(agentActor()).value).toBeInstanceOf(
        InvalidStatusTransitionError,
      );
    });
  });

  describe('complete', () => {
    test('closes a checked-in reservation', () => {
      const reservation = makeReservation({ status: 'CHECKED_IN' });

      expect(reservation.complete().isRight()).toBe(true);
      expect(reservation.status).toBe('COMPLETED');
    });

    test('refuses a reservation that is not checked in', () => {
      const reservation = makeReservation({ status: 'CONFIRMED' });

      expect(reservation.complete().value).toBeInstanceOf(
        InvalidStatusTransitionError,
      );
    });
  });

  describe('cancel', () => {
    test('lets the creator cancel their own reservation', () => {
      const creator = viewerActor('viewer-1');
      const reservation = makeReservation({
        createdBy: new UniqueEntityId('viewer-1'),
      });

      expect(reservation.cancel(creator, now).isRight()).toBe(true);
      expect(reservation.status).toBe('CANCELLED');
    });

    test('lets an AGENT cancel a reservation created by someone else', () => {
      const reservation = makeReservation({ status: 'CONFIRMED' });

      expect(reservation.cancel(agentActor(), now).isRight()).toBe(true);
    });

    test('refuses a VIEWER cancelling a reservation created by someone else', () => {
      const reservation = makeReservation({
        createdBy: new UniqueEntityId('someone-else'),
      });

      expect(
        reservation.cancel(viewerActor('viewer-1'), now).value,
      ).toBeInstanceOf(InsufficientRoleError);
      expect(reservation.status).toBe('PENDING');
    });

    test('accepts a cancellation exactly 4 hours before the scheduled time', () => {
      const reservation = makeReservation({
        scheduledAt: SlotTime.restore(new Date('2030-01-10T14:00:00.000Z')),
      });

      expect(reservation.cancel(agentActor(), now).isRight()).toBe(true);
    });

    test('refuses a cancellation less than 4 hours before the scheduled time', () => {
      const reservation = makeReservation({
        scheduledAt: SlotTime.restore(new Date('2030-01-10T14:00:00.000Z')),
      });
      const threeHoursFiftyNineBefore = new Date('2030-01-10T10:01:00.000Z');

      const result = reservation.cancel(
        agentActor(),
        threeHoursFiftyNineBefore,
      );

      expect(result.value).toBeInstanceOf(CancellationWindowExpiredError);
      expect(reservation.status).toBe('PENDING');
    });

    test('refuses cancelling a reservation that is already checked in', () => {
      const reservation = makeReservation({ status: 'CHECKED_IN' });

      expect(reservation.cancel(agentActor(), now).value).toBeInstanceOf(
        InvalidStatusTransitionError,
      );
    });
  });

  describe.each(['COMPLETED', 'CANCELLED'] as const)('when %s', (status) => {
    test('refuses to be confirmed', () => {
      expect(
        makeReservation({ status }).confirm(adminActor()).value,
      ).toBeInstanceOf(ReservationImmutableError);
    });

    test('refuses a check-in', () => {
      expect(
        makeReservation({ status }).checkIn(adminActor()).value,
      ).toBeInstanceOf(ReservationImmutableError);
    });

    test('refuses to be cancelled', () => {
      expect(
        makeReservation({ status }).cancel(adminActor(), now).value,
      ).toBeInstanceOf(ReservationImmutableError);
    });

    test('refuses to be completed', () => {
      expect(makeReservation({ status }).complete().value).toBeInstanceOf(
        ReservationImmutableError,
      );
    });

    test('reports immutability before checking the role', () => {
      expect(
        makeReservation({ status }).confirm(viewerActor()).value,
      ).toBeInstanceOf(ReservationImmutableError);
    });
  });
});
