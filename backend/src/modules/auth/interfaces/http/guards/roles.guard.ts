import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@src/core/auth/role.js';
import type { AuthUser } from '@src/modules/auth/interfaces/http/decorators/current-user.decorator.js';
import { ROLES_KEY } from '@src/modules/auth/interfaces/http/decorators/roles.decorator.js';

/**
 * Global guard, runs after JwtAuthGuard. First line of defence for @Roles();
 * the domain checks the same rule again, so a use case is safe on its own.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!roles?.length) return true;

    const user = context.switchToHttp().getRequest<{ user?: AuthUser }>().user;
    if (!user || !roles.includes(user.role)) {
      throw new ForbiddenException(
        `This action requires one of: ${roles.join(', ')}.`,
      );
    }
    return true;
  }
}
