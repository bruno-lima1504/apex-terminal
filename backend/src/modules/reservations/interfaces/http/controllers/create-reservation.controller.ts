import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { toHttpException } from '@src/infra/http/domain-error.presenter.js';
import { openApi } from '@src/infra/http/openapi.js';
import {
  type AuthUser,
  CurrentUser,
} from '@src/modules/auth/interfaces/http/decorators/current-user.decorator.js';
import { CreateReservation } from '@src/modules/reservations/domain/reservation/application/use-cases/create-reservation.js';
import {
  ReservationPresenter,
  type ReservationResponse,
  reservationResponseSchema,
} from '@src/modules/reservations/interfaces/http/presenters/reservation.presenter.js';
import {
  type CreateReservationBody,
  createReservationBodySchema,
} from '@src/modules/reservations/interfaces/http/schemas/reservation.schemas.js';
import { toActor } from '../to-actor.js';

@ApiTags('reservations')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Missing, invalid or expired access token.',
})
@Controller('reservations')
export class CreateReservationController {
  constructor(private readonly createReservation: CreateReservation) {}

  @Post()
  @ApiOperation({ summary: 'Create a reservation (starts as PENDING)' })
  @ApiCreatedResponse({ schema: openApi(reservationResponseSchema) })
  @ApiNotFoundResponse({ description: 'SLOT_NOT_FOUND or PASSENGER_NOT_FOUND' })
  @ApiConflictResponse({ description: 'SLOT_ALREADY_BOOKED' })
  @ApiUnprocessableEntityResponse({
    description: 'INVALID_SLOT_TIME or SLOT_UNAVAILABLE',
  })
  async handle(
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
}
