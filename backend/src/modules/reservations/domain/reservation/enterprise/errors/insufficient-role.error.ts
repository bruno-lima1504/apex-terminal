import { DomainError } from '@src/core/errors/domain-error.js';

export class InsufficientRoleError extends DomainError {
  readonly code = 'INSUFFICIENT_ROLE';

  constructor(action: string) {
    super(`You are not allowed to ${action} this reservation.`);
  }
}
