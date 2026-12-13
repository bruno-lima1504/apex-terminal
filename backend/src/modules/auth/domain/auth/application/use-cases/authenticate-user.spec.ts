import { beforeEach, describe, expect, test } from 'vitest';
import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import type {
  Encrypter,
  TokenPayload,
} from '@src/modules/auth/domain/auth/application/cryptography/encrypter.js';
import type { HashComparer } from '@src/modules/auth/domain/auth/application/cryptography/hash-comparer.js';
import { User } from '@src/modules/auth/domain/auth/enterprise/entities/user.js';
import { InvalidCredentialsError } from '@src/modules/auth/domain/auth/application/use-cases/errors/invalid-credentials.error.js';
import type { UsersRepository } from '@src/modules/auth/domain/auth/application/repositories/users-repository.js';
import { AuthenticateUser } from './authenticate-user.js';

const fakeHasher: HashComparer = {
  compare: async (plain, hash) => `hashed:${plain}` === hash,
};
const fakeEncrypter: Encrypter = {
  encrypt: async (payload: TokenPayload) => JSON.stringify(payload),
};

describe('AuthenticateUser', () => {
  let users: User[];
  let sut: AuthenticateUser;

  beforeEach(() => {
    users = [
      User.create(
        {
          name: 'Agent',
          email: 'agent@apex.dev',
          passwordHash: 'hashed:secret',
          role: 'AGENT',
        },
        new UniqueEntityId('agent-1'),
      ),
    ];
    const repository: UsersRepository = {
      findByEmail: async (email) =>
        users.find((user) => user.email === email) ?? null,
    };
    sut = new AuthenticateUser(repository, fakeHasher, fakeEncrypter);
  });

  test('issues an access token carrying the user id and role', async () => {
    const result = await sut.execute({
      email: 'agent@apex.dev',
      password: 'secret',
    });

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(JSON.parse(result.value.accessToken)).toEqual({
        sub: 'agent-1',
        role: 'AGENT',
      });
    }
  });

  test('treats the e-mail as case-insensitive', async () => {
    const result = await sut.execute({
      email: 'Agent@Apex.dev',
      password: 'secret',
    });

    expect(result.isRight()).toBe(true);
  });

  test('refuses a wrong password', async () => {
    const result = await sut.execute({
      email: 'agent@apex.dev',
      password: 'wrong',
    });

    expect(result.value).toBeInstanceOf(InvalidCredentialsError);
  });

  test('refuses an unknown e-mail with the same error as a wrong password', async () => {
    const result = await sut.execute({
      email: 'nobody@apex.dev',
      password: 'secret',
    });

    expect(result.value).toBeInstanceOf(InvalidCredentialsError);
  });
});
