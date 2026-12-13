import { type Either, left, right } from '@src/core/either.js';
import { InvalidSlotTimeError } from '@src/modules/reservations/domain/reservation/enterprise/errors/invalid-slot-time.error.js';

/**
 * Date + hour of a reservation. Slots are one-hour windows, so a valid
 * time is always on the hour (minutes, seconds and milliseconds at zero).
 */
export class SlotTime {
  private constructor(readonly value: Date) {}

  static create(
    value: Date,
    now: Date,
  ): Either<InvalidSlotTimeError, SlotTime> {
    if (Number.isNaN(value.getTime())) {
      return left(
        new InvalidSlotTimeError('The scheduled time is not a valid date.'),
      );
    }
    if (
      value.getUTCMinutes() !== 0 ||
      value.getUTCSeconds() !== 0 ||
      value.getUTCMilliseconds() !== 0
    ) {
      return left(
        new InvalidSlotTimeError('Slots start on the hour (e.g. 14:00).'),
      );
    }
    if (value.getTime() <= now.getTime()) {
      return left(
        new InvalidSlotTimeError('The scheduled time must be in the future.'),
      );
    }
    return right(new SlotTime(new Date(value)));
  }

  /** Rebuilds a value already validated and persisted. */
  static restore(value: Date): SlotTime {
    return new SlotTime(new Date(value));
  }

  hoursUntil(now: Date): number {
    return (this.value.getTime() - now.getTime()) / (60 * 60 * 1000);
  }

  equals(other: SlotTime): boolean {
    return this.value.getTime() === other.value.getTime();
  }
}
