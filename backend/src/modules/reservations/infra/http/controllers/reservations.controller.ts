import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { Role } from '@src/core/auth/role.js';
import { toHttpException } from '@src/infra/http/domain-error.presenter.js';
import { openApi } from '@src/infra/http/openapi.js';
import {
  type AuthUser,
  CurrentUser,
} from '@src/modules/auth/infra/http/decorators/current-user.decorator.js';
import { Roles } from '@src/modules/auth/infra/http/decorators/roles.decorator.js';
import { CancelReservation } from '@src/modules/reservations/domain/use-cases/cancel-reservation.js';
import { CheckInReservation } from '@src/modules/reservations/domain/use-cases/check-in-reservation.js';
import { ConfirmReservation } from '@src/modules/reservations/domain/use-cases/confirm-reservation.js';
import { CreateReservation } from '@src/modules/reservations/domain/use-cases/create-reservation.js';
import { GetReservationDetails } from '@src/modules/reservations/domain/use-cases/get-reservation-details.js';
import { ListReservations } from '@src/modules/reservations/domain/use-cases/list-reservations.js';
import { Actor } from '@src/modules/reservations/domain/value-objects/actor.js';
import {
  ReservationPresenter,
  reservationDetailsResponseSchema,
  reservationListResponseSchema,
  reservationResponseSchema,
  type ReservationDetailsResponse,
  type ReservationResponse,
} from '../presenters/reservation.presenter.js';
import {
  type CreateReservationBody,
  createReservationBodySchema,
  type ListReservationsQuery,
  listReservationsQuerySchema,
  reservationIdParamSchema,
} from '../schemas/reservation.schemas.js';

const toActor = (user: AuthUser) => new Actor(user.userId, user.role);

@ApiTags('reservations')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Missing, invalid or expired access token.',
})
@Controller('reservations')
export class ReservationsController {
  constructor(
    private readonly createReservation: CreateReservation,
    private readonly listReservations: ListReservations,
    private readonly getReservationDetails: GetReservationDetails,
    private readonly confirmReservation: ConfirmReservation,
    private readonly checkInReservation: CheckInReservation,
    private readonly cancelReservation: CancelReservation,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a reservation (starts as PENDING)' })
  @ApiCreatedResponse({ schema: openApi(reservationResponseSchema) })
  @ApiNotFoundResponse({ description: 'SLOT_NOT_FOUND or PASSENGER_NOT_FOUND' })
  @ApiConflictResponse({ description: 'SLOT_ALREADY_BOOKED' })
  @ApiUnprocessableEntityResponse({
    description: 'INVALID_SLOT_TIME or SLOT_UNAVAILABLE',
  })
  async create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createReservationBodySchema }) body: CreateReservationBody,
  ): Promise<ReservationResponse> {
    const result = await this.createReservation.execute({
      actor: toActor(user),
      slotId: body.slotId,
      passengerId: body.passengerId,
      scheduledAt: new Date(body.scheduledAt),
    });
    if (result.isLeft()) throw toHttpException(result.value);
    return ReservationPresenter.toHTTP(result.value.reservation);
  }

  @Get()
  @ApiOperation({ summary: 'List reservations, filtered and paginated' })
  @ApiOkResponse({ schema: openApi(reservationListResponseSchema) })
  async list(
    @Query({ schema: listReservationsQuerySchema })
    query: ListReservationsQuery,
  ) {
    const result = await this.listReservations.execute(query);
    const { items, total } = result.value;
    return {
      items: items.map((item) => ReservationPresenter.detailsToHTTP(item)),
      total,
      page: query.page,
      perPage: query.perPage,
      totalPages: Math.ceil(total / query.perPage),
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Reservation details, with slot and passenger' })
  @ApiOkResponse({ schema: openApi(reservationDetailsResponseSchema) })
  @ApiNotFoundResponse({ description: 'RESERVATION_NOT_FOUND' })
  async details(
    @Param('id', { schema: reservationIdParamSchema }) id: string,
  ): Promise<ReservationDetailsResponse> {
    const result = await this.getReservationDetails.execute({
      reservationId: id,
    });
    if (result.isLeft()) throw toHttpException(result.value);
    return ReservationPresenter.detailsToHTTP(result.value.reservation);
  }

  @Patch(':id/confirm')
  @Roles(Role.AGENT, Role.ADMIN)
  @ApiOperation({ summary: 'Confirm a pending reservation (AGENT/ADMIN)' })
  @ApiOkResponse({ schema: openApi(reservationResponseSchema) })
  @ApiForbiddenResponse({ description: 'Role is not AGENT or ADMIN' })
  @ApiNotFoundResponse({ description: 'RESERVATION_NOT_FOUND' })
  @ApiConflictResponse({ description: 'SLOT_ALREADY_BOOKED' })
  @ApiUnprocessableEntityResponse({
    description: 'INVALID_STATUS_TRANSITION or RESERVATION_IMMUTABLE',
  })
  async confirm(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: reservationIdParamSchema }) id: string,
  ): Promise<ReservationResponse> {
    const result = await this.confirmReservation.execute({
      actor: toActor(user),
      reservationId: id,
    });
    if (result.isLeft()) throw toHttpException(result.value);
    return ReservationPresenter.toHTTP(result.value.reservation);
  }

  @Patch(':id/checkin')
  @Roles(Role.AGENT, Role.ADMIN)
  @ApiOperation({ summary: 'Check in a confirmed reservation (AGENT/ADMIN)' })
  @ApiOkResponse({ schema: openApi(reservationResponseSchema) })
  @ApiForbiddenResponse({ description: 'Role is not AGENT or ADMIN' })
  @ApiNotFoundResponse({ description: 'RESERVATION_NOT_FOUND' })
  @ApiUnprocessableEntityResponse({
    description: 'INVALID_STATUS_TRANSITION or RESERVATION_IMMUTABLE',
  })
  async checkIn(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: reservationIdParamSchema }) id: string,
  ): Promise<ReservationResponse> {
    const result = await this.checkInReservation.execute({
      actor: toActor(user),
      reservationId: id,
    });
    if (result.isLeft()) throw toHttpException(result.value);
    return ReservationPresenter.toHTTP(result.value.reservation);
  }

  @Delete(':id')
  @ApiOperation({
    summary:
      'Cancel a reservation (creator or AGENT/ADMIN, at least 4h before)',
    description: 'Soft cancel: the reservation is kept with status CANCELLED.',
  })
  @ApiOkResponse({ schema: openApi(reservationResponseSchema) })
  @ApiForbiddenResponse({
    description: 'INSUFFICIENT_ROLE: not the creator nor AGENT/ADMIN',
  })
  @ApiNotFoundResponse({ description: 'RESERVATION_NOT_FOUND' })
  @ApiUnprocessableEntityResponse({
    description:
      'CANCELLATION_WINDOW_EXPIRED, INVALID_STATUS_TRANSITION or RESERVATION_IMMUTABLE',
  })
  async cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: reservationIdParamSchema }) id: string,
  ): Promise<ReservationResponse> {
    const result = await this.cancelReservation.execute({
      actor: toActor(user),
      reservationId: id,
    });
    if (result.isLeft()) throw toHttpException(result.value);
    return ReservationPresenter.toHTTP(result.value.reservation);
  }
}
