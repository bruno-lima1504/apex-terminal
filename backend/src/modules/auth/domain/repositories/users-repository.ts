import type { User } from '../entities/user.js';

export abstract class UsersRepository {
  abstract findByEmail(email: string): Promise<User | null>;
}
