import type { Reservation } from '@src/modules/reservations/domain/reservation/enterprise/entities/reservation.js';
import type { ReservationDetails } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-details.js';
import { ReservationStatus } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-status.js';
import { PassengerCategory } from '@src/modules/reservations/domain/reservation/enterprise/entities/passenger.js';
import { SlotType } from '@src/modules/reservations/domain/reservation/enterprise/entities/slot.js';
import { z } from 'zod';

/** Response shapes, declared with Zod so Swagger documents exactly what is returned. */
export const reservationResponseSchema = z.object({
  id: z.uuid(),
  status: z.enum(ReservationStatus),
  scheduledAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  createdBy: z.string(),
  slotId: z.string(),
  passengerId: z.string(),
});

export const reservationDetailsResponseSchema = z.object({
  id: z.string(),
  status: z.enum(ReservationStatus),
  scheduledAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  createdBy: z.string(),
  slot: z.object({ id: z.string(), name: z.string(), type: z.enum(SlotType) }),
  passenger: z.object({
    id: z.string(),
    fullName: z.string(),
    category: z.enum(PassengerCategory),
  }),
});

export const reservationListResponseSchema = z.object({
  items: z.array(reservationDetailsResponseSchema),
  total: z.number().int(),
  page: z.number().int(),
  perPage: z.number().int(),
  totalPages: z.number().int(),
});

export type ReservationResponse = z.infer<typeof reservationResponseSchema>;
export type ReservationDetailsResponse = z.infer<
  typeof reservationDetailsResponseSchema
>;

export class ReservationPresenter {
  static toHTTP(reservation: Reservation): ReservationResponse {
    return {
      id: reservation.id.toString(),
      status: reservation.status,
      scheduledAt: reservation.scheduledAt.value.toISOString(),
      createdAt: reservation.createdAt.toISOString(),
      createdBy: reservation.createdBy.toString(),
      slotId: reservation.slotId.toString(),
      passengerId: reservation.passengerId.toString(),
    };
  }

  static detailsToHTTP(
    details: ReservationDetails,
  ): ReservationDetailsResponse {
    return {
      ...details,
      scheduledAt: details.scheduledAt.toISOString(),
      createdAt: details.createdAt.toISOString(),
    };
  }
}
