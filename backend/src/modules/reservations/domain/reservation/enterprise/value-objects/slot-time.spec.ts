import { describe, expect, test } from 'vitest';
import { InvalidSlotTimeError } from '@src/modules/reservations/domain/reservation/enterprise/errors/invalid-slot-time.error.js';
import { SlotTime } from './slot-time.js';

const now = new Date('2030-01-10T10:00:00.000Z');

describe('SlotTime', () => {
  test('accepts a future time on the hour', () => {
    const result = SlotTime.create(new Date('2030-01-10T15:00:00.000Z'), now);

    expect(result.isRight()).toBe(true);
  });

  test('refuses a time that is not on the hour', () => {
    const result = SlotTime.create(new Date('2030-01-10T15:30:00.000Z'), now);

    expect(result.value).toBeInstanceOf(InvalidSlotTimeError);
  });

  test('refuses a time in the past', () => {
    const result = SlotTime.create(new Date('2030-01-10T09:00:00.000Z'), now);

    expect(result.value).toBeInstanceOf(InvalidSlotTimeError);
  });

  test('refuses an invalid date', () => {
    const result = SlotTime.create(new Date('not a date'), now);

    expect(result.value).toBeInstanceOf(InvalidSlotTimeError);
  });
});
