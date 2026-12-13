import { Module } from '@nestjs/common';
import { Clock } from '@src/core/util/clock.js';
import Mediator from '@src/core/events/mediator.js';
import { SystemClock } from '@src/infra/util/system-clock.js';
import { PassengersRepository } from '@src/modules/reservations/domain/repositories/passengers-repository.js';
import { ReservationsRepository } from '@src/modules/reservations/domain/repositories/reservations-repository.js';
import { SlotsRepository } from '@src/modules/reservations/domain/repositories/slots-repository.js';
import { CancelReservation } from '@src/modules/reservations/domain/use-cases/cancel-reservation.js';
import { CheckInReservation } from '@src/modules/reservations/domain/use-cases/check-in-reservation.js';
import { ConfirmReservation } from '@src/modules/reservations/domain/use-cases/confirm-reservation.js';
import { CreateReservation } from '@src/modules/reservations/domain/use-cases/create-reservation.js';
import { GetReservationDetails } from '@src/modules/reservations/domain/use-cases/get-reservation-details.js';
import { ListPassengers } from '@src/modules/reservations/domain/use-cases/list-passengers.js';
import { ListReservations } from '@src/modules/reservations/domain/use-cases/list-reservations.js';
import { ListSlots } from '@src/modules/reservations/domain/use-cases/list-slots.js';
import { PrismaPassengersRepository } from './database/prisma/repositories/prisma-passengers.repository.js';
import { PrismaReservationsRepository } from './database/prisma/repositories/prisma-reservations.repository.js';
import { PrismaSlotsRepository } from './database/prisma/repositories/prisma-slots.repository.js';
import { ReservationConfirmedHandler } from './events/reservation-confirmed.handler.js';
import { CatalogController } from './http/controllers/catalog.controller.js';
import { ReservationsController } from './http/controllers/reservations.controller.js';

/**
 * Wires the framework-free domain to its adapters. Use cases are built with
 * factories, so no Nest decorator leaks into the domain layer.
 */
@Module({
  controllers: [ReservationsController, CatalogController],
  providers: [
    { provide: ReservationsRepository, useClass: PrismaReservationsRepository },
    { provide: SlotsRepository, useClass: PrismaSlotsRepository },
    { provide: PassengersRepository, useClass: PrismaPassengersRepository },
    { provide: Clock, useClass: SystemClock },
    { provide: Mediator, useValue: new Mediator() },
    ReservationConfirmedHandler,
    {
      provide: CreateReservation,
      useFactory: (
        reservations: ReservationsRepository,
        slots: SlotsRepository,
        passengers: PassengersRepository,
        clock: Clock,
      ) => new CreateReservation(reservations, slots, passengers, clock),
      inject: [
        ReservationsRepository,
        SlotsRepository,
        PassengersRepository,
        Clock,
      ],
    },
    {
      provide: ConfirmReservation,
      useFactory: (reservations: ReservationsRepository, mediator: Mediator) =>
        new ConfirmReservation(reservations, mediator),
      inject: [ReservationsRepository, Mediator],
    },
    {
      provide: CheckInReservation,
      useFactory: (reservations: ReservationsRepository) =>
        new CheckInReservation(reservations),
      inject: [ReservationsRepository],
    },
    {
      provide: CancelReservation,
      useFactory: (reservations: ReservationsRepository, clock: Clock) =>
        new CancelReservation(reservations, clock),
      inject: [ReservationsRepository, Clock],
    },
    {
      provide: ListReservations,
      useFactory: (reservations: ReservationsRepository) =>
        new ListReservations(reservations),
      inject: [ReservationsRepository],
    },
    {
      provide: GetReservationDetails,
      useFactory: (reservations: ReservationsRepository) =>
        new GetReservationDetails(reservations),
      inject: [ReservationsRepository],
    },
    {
      provide: ListSlots,
      useFactory: (slots: SlotsRepository) => new ListSlots(slots),
      inject: [SlotsRepository],
    },
    {
      provide: ListPassengers,
      useFactory: (passengers: PassengersRepository) =>
        new ListPassengers(passengers),
      inject: [PassengersRepository],
    },
  ],
})
export class ReservationsModule {}
