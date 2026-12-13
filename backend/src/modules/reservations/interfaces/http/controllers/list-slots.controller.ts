import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { openApi } from '@src/infra/http/openapi.js';
import { ListSlots } from '@src/modules/reservations/domain/reservation/application/use-cases/list-slots.js';
import {
  CatalogPresenter,
  slotResponseSchema,
} from '@src/modules/reservations/interfaces/http/presenters/catalog.presenter.js';
import { z } from 'zod';

/** Reference data used to fill the reservation form. */
@ApiTags('catalog')
@ApiBearerAuth()
@Controller('slots')
export class ListSlotsController {
  constructor(private readonly listSlots: ListSlots) {}

  @Get()
  @ApiOperation({
    summary: 'List bookable resources (VIP lounges, hangars...)',
  })
  @ApiOkResponse({ schema: openApi(z.array(slotResponseSchema)) })
  async handle() {
    const result = await this.listSlots.execute();
    return result.value.slots.map((slot) => CatalogPresenter.slotToHTTP(slot));
  }
}
