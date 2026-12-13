import { HttpException, HttpStatus } from '@nestjs/common';
import type { DomainError } from '@src/core/errors/domain-error.js';

/**
 * Single place where domain errors become HTTP responses. Every known code is
 * listed explicitly; the response body always carries the stable `code` so
 * clients can react to it without parsing messages.
 */
const statusByCode: Record<string, HttpStatus> = {
  INVALID_CREDENTIALS: HttpStatus.UNAUTHORIZED,
  INSUFFICIENT_ROLE: HttpStatus.FORBIDDEN,
  RESERVATION_NOT_FOUND: HttpStatus.NOT_FOUND,
  SLOT_NOT_FOUND: HttpStatus.NOT_FOUND,
  PASSENGER_NOT_FOUND: HttpStatus.NOT_FOUND,
  SLOT_ALREADY_BOOKED: HttpStatus.CONFLICT,
  SLOT_UNAVAILABLE: HttpStatus.UNPROCESSABLE_ENTITY,
  CANCELLATION_WINDOW_EXPIRED: HttpStatus.UNPROCESSABLE_ENTITY,
  INVALID_STATUS_TRANSITION: HttpStatus.UNPROCESSABLE_ENTITY,
  RESERVATION_IMMUTABLE: HttpStatus.UNPROCESSABLE_ENTITY,
  INVALID_SLOT_TIME: HttpStatus.UNPROCESSABLE_ENTITY,
};

export function toHttpException(error: DomainError): HttpException {
  const statusCode = statusByCode[error.code] ?? HttpStatus.BAD_REQUEST;
  return new HttpException(
    { statusCode, code: error.code, message: error.message },
    statusCode,
  );
}
