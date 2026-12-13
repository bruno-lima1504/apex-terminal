import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, test } from 'vitest';
import type { Role } from '@src/core/auth/role.js';
import { RolesGuard } from './roles.guard.js';

function contextFor(
  role: Role,
  requiredRoles?: Role[],
): {
  guard: RolesGuard;
  context: ExecutionContext;
} {
  const reflector = new Reflector();
  const handler = () => undefined;
  if (requiredRoles) Reflect.defineMetadata('roles', requiredRoles, handler);
  const context = {
    getHandler: () => handler,
    getClass: () => class {},
    switchToHttp: () => ({
      getRequest: () => ({ user: { userId: 'u1', role } }),
    }),
  } as unknown as ExecutionContext;
  return { guard: new RolesGuard(reflector), context };
}

describe('RolesGuard', () => {
  test('lets any authenticated user through when the route declares no roles', () => {
    const { guard, context } = contextFor('VIEWER');

    expect(guard.canActivate(context)).toBe(true);
  });

  test('lets an AGENT through a route restricted to AGENT and ADMIN', () => {
    const { guard, context } = contextFor('AGENT', ['AGENT', 'ADMIN']);

    expect(guard.canActivate(context)).toBe(true);
  });

  test('rejects a VIEWER with 403 on a route restricted to AGENT and ADMIN', () => {
    const { guard, context } = contextFor('VIEWER', ['AGENT', 'ADMIN']);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
