import {
  type ArgumentMetadata,
  BadRequestException,
  HttpStatus,
  StandardSchemaValidationPipe,
  type StandardSchemaValidationPipeOptions,
} from '@nestjs/common';
import type { ErrorResponse, FieldError } from './error-response.js';

type Issues = Parameters<
  NonNullable<StandardSchemaValidationPipeOptions['exceptionFactory']>
>[0];
type Issue = Issues[number];

/** Carries the raw issues out of the base pipe so they can be named after the argument. */
class SchemaIssues {
  constructor(readonly issues: Issues) {}
}

/**
 * Validates every @Body/@Query/@Param that declares a Zod schema and answers
 * 400 VALIDATION_ERROR with one { field, message } per invalid field.
 */
export class RequestValidationPipe extends StandardSchemaValidationPipe {
  constructor() {
    super({ exceptionFactory: (issues) => new SchemaIssues(issues) });
  }

  override async transform<T = unknown>(
    value: T,
    metadata: ArgumentMetadata,
  ): Promise<T> {
    try {
      return await super.transform(value, metadata);
    } catch (error) {
      if (!(error instanceof SchemaIssues)) throw error;
      const body: ErrorResponse = {
        statusCode: HttpStatus.BAD_REQUEST,
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed.',
        errors: error.issues.map((issue) => toFieldError(issue, metadata)),
      };
      throw new BadRequestException(body);
    }
  }
}

function toFieldError(issue: Issue, metadata: ArgumentMetadata): FieldError {
  const path = (issue.path ?? [])
    .map((segment) =>
      typeof segment === 'object' ? String(segment.key) : String(segment),
    )
    .join('.');
  // A @Param('id') schema validates a bare value: name the error after the param.
  return {
    field: path || metadata.data || metadata.type,
    message: issue.message,
  };
}
