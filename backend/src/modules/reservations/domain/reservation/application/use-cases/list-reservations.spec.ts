import { beforeEach, describe, expect, test } from 'vitest';
import { makePassenger } from '@test/factories/make-passenger.js';
import { makeReservation } from '@test/factories/make-reservation.js';
import { makeSlot } from '@test/factories/make-slot.js';
import { InMemoryPassengersRepository } from '@test/in-memory/in-memory-passengers-repository.js';
import { InMemoryReservationsRepository } from '@test/in-memory/in-memory-reservations-repository.js';
import { InMemorySlotsRepository } from '@test/in-memory/in-memory-slots-repository.js';
import { SlotTime } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/slot-time.js';
import { ListReservations } from './list-reservations.js';

describe('ListReservations', () => {
  const lounge = makeSlot({ name: 'Lounge' });
  const hangar = makeSlot({ name: 'Hangar 2', type: 'HANGAR' });
  const passenger = makePassenger();
  let reservations: InMemoryReservationsRepository;
  let sut: ListReservations;

  const at = (iso: string) => SlotTime.restore(new Date(iso));

  beforeEach(async () => {
    const slots = new InMemorySlotsRepository();
    const passengers = new InMemoryPassengersRepository();
    slots.items.push(lounge, hangar);
    passengers.items.push(passenger);
    reservations = new InMemoryReservationsRepository(slots, passengers);
    sut = new ListReservations(reservations);

    const base = { passengerId: passenger.id };
    await reservations.create(
      makeReservation({
        ...base,
        slotId: lounge.id,
        scheduledAt: at('2030-01-11T09:00:00Z'),
      }),
    );
    await reservations.create(
      makeReservation({
        ...base,
        slotId: hangar.id,
        scheduledAt: at('2030-01-11T23:00:00Z'),
        status: 'CONFIRMED',
      }),
    );
    await reservations.create(
      makeReservation({
        ...base,
        slotId: lounge.id,
        scheduledAt: at('2030-01-12T00:00:00Z'),
      }),
    );
  });

  test('returns reservations with slot and passenger, ordered by scheduled time', async () => {
    const result = await sut.execute({ page: 1, perPage: 10 });

    expect(result.value.total).toBe(3);
    expect(result.value.items.map((item) => item.slot.name)).toEqual([
      'Lounge',
      'Hangar 2',
      'Lounge',
    ]);
    expect(result.value.items[0]?.passenger.fullName).toBe(passenger.fullName);
  });

  test('filters by status', async () => {
    const result = await sut.execute({
      status: 'CONFIRMED',
      page: 1,
      perPage: 10,
    });

    expect(result.value.items.map((item) => item.slot.name)).toEqual([
      'Hangar 2',
    ]);
  });

  test('filters by slot', async () => {
    const result = await sut.execute({
      slotId: hangar.id.toString(),
      page: 1,
      perPage: 10,
    });

    expect(result.value.total).toBe(1);
  });

  test('filters by calendar day (UTC), including its last hour and excluding the next midnight', async () => {
    const result = await sut.execute({
      date: '2030-01-11',
      page: 1,
      perPage: 10,
    });

    expect(result.value.total).toBe(2);
  });

  test('reads the calendar day in the given UTC offset, so 00:00Z of the next day is still included', async () => {
    // 2030-01-11 in Brasília (-03:00) runs from 03:00Z on the 11th to 03:00Z on the 12th.
    const result = await sut.execute({
      date: '2030-01-11',
      utcOffset: '-03:00',
      page: 1,
      perPage: 10,
    });

    expect(result.value.total).toBe(3);
  });

  test('paginates while reporting the total of matching reservations', async () => {
    const result = await sut.execute({ page: 2, perPage: 2 });

    expect(result.value.items).toHaveLength(1);
    expect(result.value.total).toBe(3);
  });
});
