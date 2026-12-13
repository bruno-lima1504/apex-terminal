import { Controller, Delete, Param } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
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
import { CancelReservation } from '@src/modules/reservations/domain/reservation/application/use-cases/cancel-reservation.js';
import {
  ReservationPresenter,
  type ReservationResponse,
  reservationResponseSchema,
} from '@src/modules/reservations/interfaces/http/presenters/reservation.presenter.js';
import { reservationIdParamSchema } from '@src/modules/reservations/interfaces/http/schemas/reservation.schemas.js';
import { toActor } from '../to-actor.js';

@ApiTags('reservations')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Missing, invalid or expired access token.',
})
@Controller('reservations')
export class CancelReservationController {
  constructor(private readonly cancelReservation: CancelReservation) {}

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
  async handle(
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
