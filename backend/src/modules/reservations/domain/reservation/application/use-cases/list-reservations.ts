import { type Either, right } from '@src/core/either.js';
import type {
  Paginated,
  ReservationsRepository,
} from '@src/modules/reservations/domain/reservation/application/repositories/reservations-repository.js';
import type { ReservationDetails } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-details.js';
import type { ReservationStatus } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-status.js';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export interface ListReservationsInput {
  status?: ReservationStatus;
  slotId?: string;
  /** Calendar day, formatted YYYY-MM-DD. */
  date?: string;
  /**
   * UTC offset the calendar day is read in, e.g. "-03:00" for Brasília.
   * Defaults to UTC ("Z"). Only the query changes: dates are stored in UTC.
   */
  utcOffset?: string;
  page: number;
  perPage: number;
}

export class ListReservations {
  constructor(
    private readonly reservationsRepository: ReservationsRepository,
  ) {}

  async execute(
    input: ListReservationsInput,
  ): Promise<Either<never, Paginated<ReservationDetails>>> {
    const dayStart = input.date
      ? new Date(`${input.date}T00:00:00.000${input.utcOffset ?? 'Z'}`)
      : undefined;

    const result = await this.reservationsRepository.findManyDetails(
      {
        status: input.status,
        slotId: input.slotId,
        scheduledFrom: dayStart,
        scheduledUntil: dayStart && new Date(dayStart.getTime() + ONE_DAY_MS),
      },
      { page: input.page, perPage: input.perPage },
    );
    return right(result);
  }
}
