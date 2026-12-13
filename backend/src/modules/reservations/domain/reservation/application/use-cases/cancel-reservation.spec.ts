import { beforeEach, describe, expect, test } from 'vitest';
import { agentActor, viewerActor } from '@test/factories/actors.js';
import { makeReservation } from '@test/factories/make-reservation.js';
import { FakeClock } from '@test/fakes/fake-clock.js';
import { InMemoryPassengersRepository } from '@test/in-memory/in-memory-passengers-repository.js';
import { InMemoryReservationsRepository } from '@test/in-memory/in-memory-reservations-repository.js';
import { InMemorySlotsRepository } from '@test/in-memory/in-memory-slots-repository.js';
import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import { CancellationWindowExpiredError } from '@src/modules/reservations/domain/reservation/enterprise/errors/cancellation-window-expired.error.js';
import { InsufficientRoleError } from '@src/modules/reservations/domain/reservation/enterprise/errors/insufficient-role.error.js';
import { ReservationImmutableError } from '@src/modules/reservations/domain/reservation/enterprise/errors/reservation-immutable.error.js';
import { ReservationNotFoundError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/reservation-not-found.error.js';
import { SlotTime } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/slot-time.js';
import { CancelReservation } from './cancel-reservation.js';

describe('CancelReservation', () => {
  let reservations: InMemoryReservationsRepository;
  let clock: FakeClock;
  let sut: CancelReservation;

  const scheduledAt = SlotTime.restore(new Date('2030-01-10T18:00:00.000Z'));

  beforeEach(() => {
    reservations = new InMemoryReservationsRepository(
      new InMemorySlotsRepository(),
      new InMemoryPassengersRepository(),
    );
    clock = new FakeClock();
    sut = new CancelReservation(reservations, clock);
  });

  test('cancels a confirmed reservation with more than 4 hours of notice', async () => {
    clock.set(new Date('2030-01-10T10:00:00.000Z'));
    const reservation = makeReservation({ status: 'CONFIRMED', scheduledAt });
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: agentActor(),
      reservationId: reservation.id.toString(),
    });

    expect(result.isRight()).toBe(true);
    expect(reservations.records[0]?.status).toBe('CANCELLED');
  });

  test('cancels with exactly 4 hours of notice', async () => {
    clock.set(new Date('2030-01-10T14:00:00.000Z'));
    const reservation = makeReservation({ scheduledAt });
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: agentActor(),
      reservationId: reservation.id.toString(),
    });

    expect(result.isRight()).toBe(true);
  });

  test('refuses to cancel when the reservation starts in less than 4 hours', async () => {
    clock.set(new Date('2030-01-10T14:01:00.000Z'));
    const reservation = makeReservation({ status: 'CONFIRMED', scheduledAt });
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: agentActor(),
      reservationId: reservation.id.toString(),
    });

    expect(result.value).toBeInstanceOf(CancellationWindowExpiredError);
    expect(reservations.records[0]?.status).toBe('CONFIRMED');
  });

  test('lets a VIEWER cancel a reservation they created', async () => {
    const reservation = makeReservation({
      createdBy: new UniqueEntityId('viewer-1'),
    });
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: viewerActor('viewer-1'),
      reservationId: reservation.id.toString(),
    });

    expect(result.isRight()).toBe(true);
  });

  test('refuses a VIEWER cancelling a reservation created by someone else', async () => {
    const reservation = makeReservation({
      createdBy: new UniqueEntityId('someone-else'),
    });
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: viewerActor('viewer-1'),
      reservationId: reservation.id.toString(),
    });

    expect(result.value).toBeInstanceOf(InsufficientRoleError);
  });

  test('refuses to cancel a completed reservation', async () => {
    const reservation = makeReservation({ status: 'COMPLETED' });
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: agentActor(),
      reservationId: reservation.id.toString(),
    });

    expect(result.value).toBeInstanceOf(ReservationImmutableError);
  });

  test('fails when the reservation does not exist', async () => {
    const result = await sut.execute({
      actor: agentActor(),
      reservationId: 'missing',
    });

    expect(result.value).toBeInstanceOf(ReservationNotFoundError);
  });
});
