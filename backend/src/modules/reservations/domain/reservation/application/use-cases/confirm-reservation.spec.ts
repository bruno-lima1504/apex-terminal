import { beforeEach, describe, expect, test, vi } from 'vitest';
import { adminActor, agentActor, viewerActor } from '@test/factories/actors.js';
import { makePassenger } from '@test/factories/make-passenger.js';
import { makeReservation } from '@test/factories/make-reservation.js';
import { makeSlot } from '@test/factories/make-slot.js';
import { InMemoryPassengersRepository } from '@test/in-memory/in-memory-passengers-repository.js';
import { InMemoryReservationsRepository } from '@test/in-memory/in-memory-reservations-repository.js';
import { InMemorySlotsRepository } from '@test/in-memory/in-memory-slots-repository.js';
import Mediator from '@src/core/events/mediator.js';
import type { Reservation } from '@src/modules/reservations/domain/reservation/enterprise/entities/reservation.js';
import { InsufficientRoleError } from '@src/modules/reservations/domain/reservation/enterprise/errors/insufficient-role.error.js';
import { ReservationNotFoundError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/reservation-not-found.error.js';
import { SlotAlreadyBookedError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/slot-already-booked.error.js';
import type { ReservationConfirmed } from '@src/modules/reservations/domain/reservation/enterprise/events/reservation-confirmed.event.js';
import { ConfirmReservation } from './confirm-reservation.js';

describe('ConfirmReservation', () => {
  let reservations: InMemoryReservationsRepository;
  let mediator: Mediator;
  let publishedEvents: ReservationConfirmed[];
  let sut: ConfirmReservation;

  const slot = makeSlot();
  const passenger = makePassenger();

  function pendingReservation(): Reservation {
    return makeReservation({ slotId: slot.id, passengerId: passenger.id });
  }

  beforeEach(() => {
    const slots = new InMemorySlotsRepository();
    const passengers = new InMemoryPassengersRepository();
    slots.items.push(slot);
    passengers.items.push(passenger);
    reservations = new InMemoryReservationsRepository(slots, passengers);

    mediator = new Mediator();
    publishedEvents = [];
    mediator.register('reservationConfirmed', (event: ReservationConfirmed) => {
      publishedEvents.push(event);
    });

    sut = new ConfirmReservation(reservations, mediator);
  });

  test('lets an AGENT confirm a pending reservation and publishes ReservationConfirmed', async () => {
    const reservation = pendingReservation();
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: agentActor('agent-1'),
      reservationId: reservation.id.toString(),
    });

    expect(result.isRight()).toBe(true);
    expect(reservations.records[0]?.status).toBe('CONFIRMED');
    expect(publishedEvents).toHaveLength(1);
    expect(publishedEvents[0]).toMatchObject({
      reservationId: reservation.id.toString(),
      confirmedBy: 'agent-1',
    });
  });

  test('lets an ADMIN confirm a pending reservation', async () => {
    const reservation = pendingReservation();
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: adminActor(),
      reservationId: reservation.id.toString(),
    });

    expect(result.isRight()).toBe(true);
  });

  test('refuses a VIEWER without changing the reservation or publishing events', async () => {
    const reservation = pendingReservation();
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: viewerActor(),
      reservationId: reservation.id.toString(),
    });

    expect(result.value).toBeInstanceOf(InsufficientRoleError);
    expect(reservations.records[0]?.status).toBe('PENDING');
    expect(publishedEvents).toHaveLength(0);
  });

  test('fails when the reservation does not exist', async () => {
    const result = await sut.execute({
      actor: agentActor(),
      reservationId: 'missing',
    });

    expect(result.value).toBeInstanceOf(ReservationNotFoundError);
  });

  test('refuses a second confirmation for the same slot and time', async () => {
    const first = pendingReservation();
    const second = pendingReservation();
    await reservations.create(first);
    await reservations.create(second);
    await sut.execute({
      actor: agentActor(),
      reservationId: first.id.toString(),
    });

    const result = await sut.execute({
      actor: agentActor(),
      reservationId: second.id.toString(),
    });

    expect(result.value).toBeInstanceOf(SlotAlreadyBookedError);
    expect(reservations.records.map((record) => record.status)).toEqual([
      'CONFIRMED',
      'PENDING',
    ]);
    expect(publishedEvents).toHaveLength(1);
  });

  test('returns SlotAlreadyBookedError when storage rejects a confirmation that raced past the check', async () => {
    const first = pendingReservation();
    const second = pendingReservation();
    await reservations.create(first);
    await reservations.create(second);
    await sut.execute({
      actor: agentActor(),
      reservationId: first.id.toString(),
    });
    // Simulates the parallel request: its check ran before the first commit.
    vi.spyOn(reservations, 'existsActiveInSlot').mockResolvedValueOnce(false);

    const result = await sut.execute({
      actor: agentActor(),
      reservationId: second.id.toString(),
    });

    expect(result.value).toBeInstanceOf(SlotAlreadyBookedError);
    expect(reservations.records[1]?.status).toBe('PENDING');
    expect(publishedEvents).toHaveLength(1);
  });

  test('allows confirming the same slot and time again once the previous reservation is cancelled', async () => {
    const cancelled = makeReservation({
      slotId: slot.id,
      passengerId: passenger.id,
      status: 'CANCELLED',
    });
    const reservation = pendingReservation();
    await reservations.create(cancelled);
    await reservations.create(reservation);

    const result = await sut.execute({
      actor: agentActor(),
      reservationId: reservation.id.toString(),
    });

    expect(result.isRight()).toBe(true);
  });
});
