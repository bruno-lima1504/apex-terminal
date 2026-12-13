import { DomainError } from '@src/core/errors/domain-error.js';

export class CancellationWindowExpiredError extends DomainError {
  readonly code = 'CANCELLATION_WINDOW_EXPIRED';

  constructor(minimumNoticeHours: number) {
    super(
      `Reservations can only be cancelled at least ${minimumNoticeHours} hours before the scheduled time.`,
    );
  }
}
