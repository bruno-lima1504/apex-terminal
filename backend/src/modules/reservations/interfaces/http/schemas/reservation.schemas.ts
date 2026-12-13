import { ReservationStatus } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-status.js';
import { z } from 'zod';

export const reservationIdParamSchema = z.uuid();

export const createReservationBodySchema = z.object({
  slotId: z.uuid(),
  passengerId: z.uuid(),
  scheduledAt: z.iso
    .datetime({ offset: true })
    .describe(
      'Start of the one-hour slot, on the hour. E.g. 2030-01-11T14:00:00Z',
    ),
});

export type CreateReservationBody = z.infer<typeof createReservationBodySchema>;

export const listReservationsQuerySchema = z.object({
  status: z.enum(ReservationStatus).optional(),
  date: z.iso.date().optional().describe('Calendar day (YYYY-MM-DD)'),
  utcOffset: z
    .string()
    .regex(/^[+-](0\d|1[0-4]):00$/)
    .optional()
    .describe('UTC offset the day is read in, e.g. -03:00. Defaults to UTC'),
  slotId: z.uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(50).default(10),
});

export type ListReservationsQuery = z.infer<typeof listReservationsQuerySchema>;
