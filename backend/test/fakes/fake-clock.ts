import { Clock } from '@src/core/util/clock.js';

export class FakeClock extends Clock {
  constructor(private current: Date = new Date('2030-01-10T10:00:00.000Z')) {
    super();
  }

  now(): Date {
    return new Date(this.current);
  }

  set(date: Date): void {
    this.current = new Date(date);
  }
}
