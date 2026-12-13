import { Module } from '@nestjs/common';
import { Clock } from '@src/core/util/clock.js';
import Mediator from '@src/core/events/mediator.js';
import { SystemClock } from '@src/infra/util/system-clock.js';
import { PassengersRepository } from '@src/modules/reservations/domain/reservation/application/repositories/passengers-repository.js';
import { ReservationsRepository } from '@src/modules/reservations/domain/reservation/application/repositories/reservations-repository.js';
import { SlotsRepository } from '@src/modules/reservations/domain/reservation/application/repositories/slots-repository.js';
import { CancelReservation } from '@src/modules/reservations/domain/reservation/application/use-cases/cancel-reservation.js';
import { CheckInReservation } from '@src/modules/reservations/domain/reservation/application/use-cases/check-in-reservation.js';
import { ConfirmReservation } from '@src/modules/reservations/domain/reservation/application/use-cases/confirm-reservation.js';
import { CreateReservation } from '@src/modules/reservations/domain/reservation/application/use-cases/create-reservation.js';
import { GetReservationDetails } from '@src/modules/reservations/domain/reservation/application/use-cases/get-reservation-details.js';
import { ListPassengers } from '@src/modules/reservations/domain/reservation/application/use-cases/list-passengers.js';
import { ListReservations } from '@src/modules/reservations/domain/reservation/application/use-cases/list-reservations.js';
import { ListSlots } from '@src/modules/reservations/domain/reservation/application/use-cases/list-slots.js';
import { PrismaPassengersRepository } from '@src/modules/reservations/infra/database/repositories/prisma-passengers.repository.js';
import { PrismaReservationsRepository } from '@src/modules/reservations/infra/database/repositories/prisma-reservations.repository.js';
import { PrismaSlotsRepository } from '@src/modules/reservations/infra/database/repositories/prisma-slots.repository.js';
import { ReservationConfirmedHandler } from '@src/modules/reservations/infra/events/reservation-confirmed.handler.js';
import { CancelReservationController } from '@src/modules/reservations/interfaces/http/controllers/cancel-reservation.controller.js';
import { CheckInReservationController } from '@src/modules/reservations/interfaces/http/controllers/check-in-reservation.controller.js';
import { ConfirmReservationController } from '@src/modules/reservations/interfaces/http/controllers/confirm-reservation.controller.js';
import { CreateReservationController } from '@src/modules/reservations/interfaces/http/controllers/create-reservation.controller.js';
import { GetReservationDetailsController } from '@src/modules/reservations/interfaces/http/controllers/get-reservation-details.controller.js';
import { ListPassengersController } from '@src/modules/reservations/interfaces/http/controllers/list-passengers.controller.js';
import { ListReservationsController } from '@src/modules/reservations/interfaces/http/controllers/list-reservations.controller.js';
import { ListSlotsController } from '@src/modules/reservations/interfaces/http/controllers/list-slots.controller.js';

/**
 * Wires the framework-free domain to its adapters. Use cases are built with
 * factories, so no Nest decorator leaks into the domain layer.
 */
@Module({
  controllers: [
    CreateReservationController,
    ListReservationsController,
    GetReservationDetailsController,
    ConfirmReservationController,
    CheckInReservationController,
    CancelReservationController,
    ListSlotsController,
    ListPassengersController,
  ],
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
