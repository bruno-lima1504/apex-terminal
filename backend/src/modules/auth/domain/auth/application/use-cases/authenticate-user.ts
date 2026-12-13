import { type Either, left, right } from '@src/core/either.js';
import type { Encrypter } from '@src/modules/auth/domain/auth/application/cryptography/encrypter.js';
import type { HashComparer } from '@src/modules/auth/domain/auth/application/cryptography/hash-comparer.js';
import { InvalidCredentialsError } from '@src/modules/auth/domain/auth/application/use-cases/errors/invalid-credentials.error.js';
import type { UsersRepository } from '@src/modules/auth/domain/auth/application/repositories/users-repository.js';

export interface AuthenticateUserInput {
  email: string;
  password: string;
}

export class AuthenticateUser {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly hashComparer: HashComparer,
    private readonly encrypter: Encrypter,
  ) {}

  async execute(
    input: AuthenticateUserInput,
  ): Promise<Either<InvalidCredentialsError, { accessToken: string }>> {
    const user = await this.usersRepository.findByEmail(
      input.email.toLowerCase(),
    );
    // Same error for unknown e-mail and wrong password: no user enumeration.
    if (!user) return left(new InvalidCredentialsError());

    const passwordMatches = await this.hashComparer.compare(
      input.password,
      user.passwordHash,
    );
    if (!passwordMatches) return left(new InvalidCredentialsError());

    const accessToken = await this.encrypter.encrypt({
      sub: user.id.toString(),
      role: user.role,
    });
    return right({ accessToken });
  }
}
