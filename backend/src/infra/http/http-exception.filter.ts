import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import type { ErrorResponse } from './error-response.js';

const codeByStatus: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
};

/**
 * Gives every error the same body. Responses built by the validation pipe or
 * the domain error presenter already carry a code and pass through; framework
 * exceptions (guards, unknown routes) get one from their status; anything
 * unexpected is logged and answered with a generic 500.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const body = this.toErrorResponse(exception);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(body.statusCode)
      .json(body);
  }

  private toErrorResponse(exception: unknown): ErrorResponse {
    if (!(exception instanceof HttpException)) {
      this.logger.error(exception);
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        code: 'INTERNAL_ERROR',
        message: 'Internal server error.',
      };
    }

    const statusCode = exception.getStatus();
    const response = exception.getResponse();
    if (typeof response === 'object' && 'code' in response) {
      return response as ErrorResponse;
    }
    const message =
      typeof response === 'string'
        ? response
        : String(
            (response as { message?: unknown }).message ?? exception.message,
          );
    return {
      statusCode,
      code: codeByStatus[statusCode] ?? 'HTTP_ERROR',
      message,
    };
  }
}
