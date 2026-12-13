import { beforeEach, describe, expect, test } from 'vitest';
import { agentActor, viewerActor } from '@test/factories/actors.js';
import { InsufficientRoleError } from '@src/modules/reservations/domain/reservation/enterprise/errors/insufficient-role.error.js';
import { makePassenger } from '@test/factories/make-passenger.js';
import { makeReservation } from '@test/factories/make-reservation.js';
import { makeSlot } from '@test/factories/make-slot.js';
import { FakeClock } from '@test/fakes/fake-clock.js';
import { InMemoryPassengersRepository } from '@test/in-memory/in-memory-passengers-repository.js';
import { InMemoryReservationsRepository } from '@test/in-memory/in-memory-reservations-repository.js';
import { InMemorySlotsRepository } from '@test/in-memory/in-memory-slots-repository.js';
import { InvalidSlotTimeError } from '@src/modules/reservations/domain/reservation/enterprise/errors/invalid-slot-time.error.js';
import { PassengerNotFoundError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/passenger-not-found.error.js';
import { SlotAlreadyBookedError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/slot-already-booked.error.js';
import { SlotNotFoundError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/slot-not-found.error.js';
import { SlotUnavailableError } from '@src/modules/reservations/domain/reservation/enterprise/errors/slot-unavailable.error.js';
import { SlotTime } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/slot-time.js';
import { CreateReservation } from './create-reservation.js';

describe('CreateReservation', () => {
  let slots: InMemorySlotsRepository;
  let passengers: InMemoryPassengersRepository;
  let reservations: InMemoryReservationsRepository;
  let sut: CreateReservation;

  const scheduledAt = new Date('2030-01-11T14:00:00.000Z');

  beforeEach(() => {
    slots = new InMemorySlotsRepository();
    passengers = new InMemoryPassengersRepository();
    reservations = new InMemoryReservationsRepository(slots, passengers);
    sut = new CreateReservation(
      reservations,
      slots,
      passengers,
      new FakeClock(),
    );
  });

  test('creates a PENDING reservation recording the operator who created it', async () => {
    const slot = makeSlot();
    const passenger = makePassenger();
    slots.items.push(slot);
    passengers.items.push(passenger);

    const result = await sut.execute({
      actor: agentActor('agent-1'),
      slotId: slot.id.toString(),
      passengerId: passenger.id.toString(),
      scheduledAt,
    });

    expect(result.isRight()).toBe(true);
    expect(reservations.records).toHaveLength(1);
    expect(reservations.records[0]).toMatchObject({
      status: 'PENDING',
      createdBy: 'agent-1',
      scheduledAt,
    });
  });

  test('refuses a VIEWER, who is read-only, without creating anything', async () => {
    const slot = makeSlot();
    const passenger = makePassenger();
    slots.items.push(slot);
    passengers.items.push(passenger);

    const result = await sut.execute({
      actor: viewerActor(),
      slotId: slot.id.toString(),
      passengerId: passenger.id.toString(),
      scheduledAt,
    });

    expect(result.value).toBeInstanceOf(InsufficientRoleError);
    expect(reservations.records).toHaveLength(0);
  });

  test('fails when the slot does not exist', async () => {
    const passenger = makePassenger();
    passengers.items.push(passenger);

    const result = await sut.execute({
      actor: agentActor(),
      slotId: 'missing-slot',
      passengerId: passenger.id.toString(),
      scheduledAt,
    });

    expect(result.value).toBeInstanceOf(SlotNotFoundError);
  });

  test('fails when the slot is inactive', async () => {
    const slot = makeSlot({ active: false });
    const passenger = makePassenger();
    slots.items.push(slot);
    passengers.items.push(passenger);

    const result = await sut.execute({
      actor: agentActor(),
      slotId: slot.id.toString(),
      passengerId: passenger.id.toString(),
      scheduledAt,
    });

    expect(result.value).toBeInstanceOf(SlotUnavailableError);
  });

  test('fails when the passenger does not exist', async () => {
    const slot = makeSlot();
    slots.items.push(slot);

    const result = await sut.execute({
      actor: agentActor(),
      slotId: slot.id.toString(),
      passengerId: 'missing-passenger',
      scheduledAt,
    });

    expect(result.value).toBeInstanceOf(PassengerNotFoundError);
  });

  test('fails when the scheduled time is in the past', async () => {
    const slot = makeSlot();
    const passenger = makePassenger();
    slots.items.push(slot);
    passengers.items.push(passenger);

    const result = await sut.execute({
      actor: agentActor(),
      slotId: slot.id.toString(),
      passengerId: passenger.id.toString(),
      scheduledAt: new Date('2030-01-09T14:00:00.000Z'),
    });

    expect(result.value).toBeInstanceOf(InvalidSlotTimeError);
    expect(reservations.records).toHaveLength(0);
  });

  test('fails when the slot already has a confirmed reservation at that time', async () => {
    const slot = makeSlot();
    const passenger = makePassenger();
    slots.items.push(slot);
    passengers.items.push(passenger);
    await reservations.create(
      makeReservation({
        slotId: slot.id,
        passengerId: passenger.id,
        scheduledAt: SlotTime.restore(scheduledAt),
        status: 'CONFIRMED',
      }),
    );

    const result = await sut.execute({
      actor: agentActor(),
      slotId: slot.id.toString(),
      passengerId: passenger.id.toString(),
      scheduledAt,
    });

    expect(result.value).toBeInstanceOf(SlotAlreadyBookedError);
    expect(reservations.records).toHaveLength(1);
  });
});
