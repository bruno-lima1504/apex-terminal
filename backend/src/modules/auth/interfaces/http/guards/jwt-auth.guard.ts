import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@src/core/auth/role.js';
import type { Request } from 'express';
import { z } from 'zod';
import type { AuthUser } from '@src/modules/auth/interfaces/http/decorators/current-user.decorator.js';
import { IS_PUBLIC_KEY } from '@src/modules/auth/interfaces/http/decorators/public.decorator.js';

const tokenPayloadSchema = z.object({
  sub: z.string().min(1),
  role: z.enum(Role),
});

/** Global guard: every route requires a valid Bearer access token unless @Public(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Missing access token.');
    }

    try {
      const payload = tokenPayloadSchema.parse(
        await this.jwtService.verifyAsync(token),
      );
      request.user = { userId: payload.sub, role: payload.role };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token.');
    }
  }
}
