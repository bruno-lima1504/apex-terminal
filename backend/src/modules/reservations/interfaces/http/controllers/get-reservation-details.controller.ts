import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { toHttpException } from '@src/infra/http/domain-error.presenter.js';
import { openApi } from '@src/infra/http/openapi.js';
import { GetReservationDetails } from '@src/modules/reservations/domain/reservation/application/use-cases/get-reservation-details.js';
import {
  type ReservationDetailsResponse,
  ReservationPresenter,
  reservationDetailsResponseSchema,
} from '@src/modules/reservations/interfaces/http/presenters/reservation.presenter.js';
import { reservationIdParamSchema } from '@src/modules/reservations/interfaces/http/schemas/reservation.schemas.js';

@ApiTags('reservations')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Missing, invalid or expired access token.',
})
@Controller('reservations')
export class GetReservationDetailsController {
  constructor(private readonly getReservationDetails: GetReservationDetails) {}

  @Get(':id')
  @ApiOperation({ summary: 'Reservation details, with slot and passenger' })
  @ApiOkResponse({ schema: openApi(reservationDetailsResponseSchema) })
  @ApiNotFoundResponse({ description: 'RESERVATION_NOT_FOUND' })
  async handle(
    @Param('id', { schema: reservationIdParamSchema }) id: string,
  ): Promise<ReservationDetailsResponse> {
    const result = await this.getReservationDetails.execute({
      reservationId: id,
    });
    if (result.isLeft()) throw toHttpException(result.value);
    return ReservationPresenter.detailsToHTTP(result.value.reservation);
  }
}
