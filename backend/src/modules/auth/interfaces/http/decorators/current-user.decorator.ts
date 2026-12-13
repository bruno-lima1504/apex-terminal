import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Role } from '@src/core/auth/role.js';

/** The authenticated user, as decoded from the access token by JwtAuthGuard. */
export interface AuthUser {
  userId: string;
  role: Role;
}

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext): AuthUser =>
    context.switchToHttp().getRequest<{ user: AuthUser }>().user,
);
