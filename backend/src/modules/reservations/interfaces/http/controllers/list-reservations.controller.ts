import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { openApi } from '@src/infra/http/openapi.js';
import { ListReservations } from '@src/modules/reservations/domain/reservation/application/use-cases/list-reservations.js';
import {
  ReservationPresenter,
  reservationListResponseSchema,
} from '@src/modules/reservations/interfaces/http/presenters/reservation.presenter.js';
import {
  type ListReservationsQuery,
  listReservationsQuerySchema,
} from '@src/modules/reservations/interfaces/http/schemas/reservation.schemas.js';

@ApiTags('reservations')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Missing, invalid or expired access token.',
})
@Controller('reservations')
export class ListReservationsController {
  constructor(private readonly listReservations: ListReservations) {}

  @Get()
  @ApiOperation({ summary: 'List reservations, filtered and paginated' })
  @ApiOkResponse({ schema: openApi(reservationListResponseSchema) })
  async handle(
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
}
