import { Clock } from '@src/core/util/clock.js';

export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}
