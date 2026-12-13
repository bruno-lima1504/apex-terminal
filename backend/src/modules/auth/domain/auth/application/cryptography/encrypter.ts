import type { Role } from '@src/core/auth/role.js';

export interface TokenPayload {
  sub: string;
  role: Role;
}

export abstract class Encrypter {
  abstract encrypt(payload: TokenPayload): Promise<string>;
}
