import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { openApi } from '@src/infra/http/openapi.js';
import { ListPassengers } from '@src/modules/reservations/domain/reservation/application/use-cases/list-passengers.js';
import {
  CatalogPresenter,
  passengerResponseSchema,
} from '@src/modules/reservations/interfaces/http/presenters/catalog.presenter.js';
import { z } from 'zod';

/** Reference data used to fill the reservation form. */
@ApiTags('catalog')
@ApiBearerAuth()
@Controller('passengers')
export class ListPassengersController {
  constructor(private readonly listPassengers: ListPassengers) {}

  @Get()
  @ApiOperation({ summary: 'List passengers' })
  @ApiOkResponse({ schema: openApi(z.array(passengerResponseSchema)) })
  async handle() {
    const result = await this.listPassengers.execute();
    return result.value.passengers.map((passenger) =>
      CatalogPresenter.passengerToHTTP(passenger),
    );
  }
}
