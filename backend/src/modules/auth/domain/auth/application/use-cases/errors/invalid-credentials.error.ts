import { DomainError } from '@src/core/errors/domain-error.js';

export class InvalidCredentialsError extends DomainError {
  readonly code = 'INVALID_CREDENTIALS';

  constructor() {
    super('Invalid e-mail or password.');
  }
}
