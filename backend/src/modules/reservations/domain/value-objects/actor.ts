import { Role } from '@src/core/auth/role.js';

/** The authenticated user performing an action on a reservation. */
export class Actor {
  constructor(
    readonly userId: string,
    readonly role: Role,
  ) {}

  /** Terminal operators (AGENT, ADMIN) can confirm and check reservations in. */
  canOperate(): boolean {
    return this.role === Role.AGENT || this.role === Role.ADMIN;
  }
}
