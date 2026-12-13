import { Controller, Param, Patch } from '@nestjs/common';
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
import { Role } from '@src/core/auth/role.js';
import { toHttpException } from '@src/infra/http/domain-error.presenter.js';
import { openApi } from '@src/infra/http/openapi.js';
import {
  type AuthUser,
  CurrentUser,
} from '@src/modules/auth/interfaces/http/decorators/current-user.decorator.js';
import { Roles } from '@src/modules/auth/interfaces/http/decorators/roles.decorator.js';
import { CheckInReservation } from '@src/modules/reservations/domain/reservation/application/use-cases/check-in-reservation.js';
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
export class CheckInReservationController {
  constructor(private readonly checkInReservation: CheckInReservation) {}

  @Patch(':id/checkin')
  @Roles(Role.AGENT, Role.ADMIN)
  @ApiOperation({ summary: 'Check in a confirmed reservation (AGENT/ADMIN)' })
  @ApiOkResponse({ schema: openApi(reservationResponseSchema) })
  @ApiForbiddenResponse({ description: 'Role is not AGENT or ADMIN' })
  @ApiNotFoundResponse({ description: 'RESERVATION_NOT_FOUND' })
  @ApiUnprocessableEntityResponse({
    description: 'INVALID_STATUS_TRANSITION or RESERVATION_IMMUTABLE',
  })
  async handle(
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
}
