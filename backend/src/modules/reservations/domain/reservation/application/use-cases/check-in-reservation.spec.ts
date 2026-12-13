import { beforeEach, describe, expect, test } from 'vitest';
import { agentActor, viewerActor } from '@test/factories/actors.js';
import { makeReservation } from '@test/factories/make-reservation.js';
import { InMemoryPassengersRepository } from '@test/in-memory/in-memory-passengers-repository.js';
import { InMemoryReservationsRepository } from '@test/in-memory/in-memory-reservations-repository.js';
import { InMemorySlotsRepository } from '@test/in-memory/in-memory-slots-repository.js';
import { InsufficientRoleError } from '@src/modules/reservations/domain/reservation/enterprise/errors/insufficient-role.error.js';
import { InvalidStatusTransitionError } from '@src/modules/reservations/domain/reservation/enterprise/errors/invalid-status-transition.error.js';
import { ReservationNotFoundError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/reservation-not-found.error.js';
import { CheckInReservation } from './check-in-reservation.js';

describe('CheckInReservation', () => {
  let reservations: InMemoryReservationsRepository;
  let sut: CheckInReservation;

  beforeEach(() => {
    reservations = new InMemoryReservationsRepository(
      new InMemorySlotsRepository(),
      new InMemoryPassengersRepository(),
    );
    sut = new CheckInReservation(reservations);
  });

  test('lets an AGENT check in a confirmed reservation', async () => {
    const reservation = makeReservation({ status: 'CONFIRMED' });
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: agentActor(),
      reservationId: reservation.id.toString(),
    });

    expect(result.isRight()).toBe(true);
    expect(reservations.records[0]?.status).toBe('CHECKED_IN');
  });

  test('refuses a VIEWER', async () => {
    const reservation = makeReservation({ status: 'CONFIRMED' });
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: viewerActor(),
      reservationId: reservation.id.toString(),
    });

    expect(result.value).toBeInstanceOf(InsufficientRoleError);
    expect(reservations.records[0]?.status).toBe('CONFIRMED');
  });

  test('refuses a reservation that is still pending', async () => {
    const reservation = makeReservation({ status: 'PENDING' });
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: agentActor(),
      reservationId: reservation.id.toString(),
    });

    expect(result.value).toBeInstanceOf(InvalidStatusTransitionError);
  });

  test('fails when the reservation does not exist', async () => {
    const result = await sut.execute({
      actor: agentActor(),
      reservationId: 'missing',
    });

    expect(result.value).toBeInstanceOf(ReservationNotFoundError);
  });
});
