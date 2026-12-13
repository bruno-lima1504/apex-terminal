import type { AuthUser } from '@src/modules/auth/interfaces/http/decorators/current-user.decorator.js';
import { Actor } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/actor.js';

/** Translates the authenticated HTTP user into the domain's Actor. */
export const toActor = (user: AuthUser) => new Actor(user.userId, user.role);
