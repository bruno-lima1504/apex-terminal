import { describe, expect, test } from 'vitest';
import { InsufficientRoleError } from '@src/modules/reservations/domain/reservation/enterprise/errors/insufficient-role.error.js';
import { ReservationNotFoundError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/reservation-not-found.error.js';
import { SlotAlreadyBookedError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/slot-already-booked.error.js';
import { CancellationWindowExpiredError } from '@src/modules/reservations/domain/reservation/enterprise/errors/cancellation-window-expired.error.js';
import { toHttpException } from './domain-error.presenter.js';

describe('toHttpException', () => {
  test.each([
    [new ReservationNotFoundError('r1'), 404],
    [new InsufficientRoleError('confirm'), 403],
    [new SlotAlreadyBookedError('s1', new Date()), 409],
    [new CancellationWindowExpiredError(4), 422],
  ])('maps %o to HTTP %i with its code in the body', (error, status) => {
    const exception = toHttpException(error);

    expect(exception.getStatus()).toBe(status);
    expect(exception.getResponse()).toMatchObject({
      code: error.code,
      message: error.message,
    });
  });
});
