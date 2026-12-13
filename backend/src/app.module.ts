import { Module } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { DatabaseModule } from '@src/infra/database/database.module.js';
import { HttpExceptionFilter } from '@src/infra/http/http-exception.filter.js';
import { RequestValidationPipe } from '@src/infra/http/request-validation.pipe.js';
import { AuthModule } from '@src/modules/auth/auth.module.js';
import { ReservationsModule } from '@src/modules/reservations/reservations.module.js';

@Module({
  imports: [DatabaseModule, AuthModule, ReservationsModule],
  providers: [
    { provide: APP_PIPE, useValue: new RequestValidationPipe() },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {}
