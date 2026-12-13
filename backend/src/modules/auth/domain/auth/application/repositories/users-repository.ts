import type { User } from '@src/modules/auth/domain/auth/enterprise/entities/user.js';

export abstract class UsersRepository {
  abstract findByEmail(email: string): Promise<User | null>;
}
