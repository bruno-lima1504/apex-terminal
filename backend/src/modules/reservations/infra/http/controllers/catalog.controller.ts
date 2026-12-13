import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { openApi } from '@src/infra/http/openapi.js';
import { ListPassengers } from '@src/modules/reservations/domain/use-cases/list-passengers.js';
import { ListSlots } from '@src/modules/reservations/domain/use-cases/list-slots.js';
import { z } from 'zod';
import {
  CatalogPresenter,
  passengerResponseSchema,
  slotResponseSchema,
} from '../presenters/catalog.presenter.js';

/** Reference data used to fill the reservation form. */
@ApiTags('catalog')
@ApiBearerAuth()
@Controller()
export class CatalogController {
  constructor(
    private readonly listSlots: ListSlots,
    private readonly listPassengers: ListPassengers,
  ) {}

  @Get('slots')
  @ApiOperation({
    summary: 'List bookable resources (VIP lounges, hangars...)',
  })
  @ApiOkResponse({ schema: openApi(z.array(slotResponseSchema)) })
  async slots() {
    const result = await this.listSlots.execute();
    return result.value.slots.map((slot) => CatalogPresenter.slotToHTTP(slot));
  }

  @Get('passengers')
  @ApiOperation({ summary: 'List passengers' })
  @ApiOkResponse({ schema: openApi(z.array(passengerResponseSchema)) })
  async passengers() {
    const result = await this.listPassengers.execute();
    return result.value.passengers.map((passenger) =>
      CatalogPresenter.passengerToHTTP(passenger),
    );
  }
}
