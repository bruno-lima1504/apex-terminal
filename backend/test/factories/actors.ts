import { Actor } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/actor.js';

export const adminActor = (userId = 'admin-user') => new Actor(userId, 'ADMIN');
export const agentActor = (userId = 'agent-user') => new Actor(userId, 'AGENT');
export const viewerActor = (userId = 'viewer-user') =>
  new Actor(userId, 'VIEWER');
