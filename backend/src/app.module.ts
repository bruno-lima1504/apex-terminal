import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { DatabaseModule } from '@src/infra/database/database.module.js';
import { AuthModule } from '@src/modules/auth/infra/auth.module.js';
import { ReservationsModule } from '@src/modules/reservations/infra/reservations.module.js';

@Module({
  imports: [DatabaseModule, AuthModule, ReservationsModule],
  providers: [
    // Validates every @Body/@Param/@Query that declares a Zod schema.
    { provide: APP_PIPE, useValue: new StandardSchemaValidationPipe() },
  ],
})
export class AppModule {}
