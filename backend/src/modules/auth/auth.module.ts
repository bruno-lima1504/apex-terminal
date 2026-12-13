import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { env } from '@src/infra/env.js';
import { Encrypter } from '@src/modules/auth/domain/auth/application/cryptography/encrypter.js';
import { HashComparer } from '@src/modules/auth/domain/auth/application/cryptography/hash-comparer.js';
import { UsersRepository } from '@src/modules/auth/domain/auth/application/repositories/users-repository.js';
import { AuthenticateUser } from '@src/modules/auth/domain/auth/application/use-cases/authenticate-user.js';
import { JwtEncrypter } from '@src/modules/auth/infra/cryptography/jwt-encrypter.js';
import { ScryptHasher } from '@src/modules/auth/infra/cryptography/scrypt-hasher.js';
import { PrismaUsersRepository } from '@src/modules/auth/infra/database/repositories/prisma-users.repository.js';
import { AuthenticateController } from '@src/modules/auth/interfaces/http/controllers/authenticate.controller.js';
import { JwtAuthGuard } from '@src/modules/auth/interfaces/http/guards/jwt-auth.guard.js';
import { RolesGuard } from '@src/modules/auth/interfaces/http/guards/roles.guard.js';

@Module({
  imports: [
    JwtModule.register({
      secret: env.JWT_SECRET,
      signOptions: { expiresIn: env.JWT_EXPIRES_IN as `${number}h` },
    }),
  ],
  controllers: [AuthenticateController],
  providers: [
    { provide: UsersRepository, useClass: PrismaUsersRepository },
    { provide: HashComparer, useClass: ScryptHasher },
    { provide: Encrypter, useClass: JwtEncrypter },
    {
      // The use case stays framework-free: Nest only wires its dependencies.
      provide: AuthenticateUser,
      useFactory: (
        users: UsersRepository,
        hasher: HashComparer,
        encrypter: Encrypter,
      ) => new AuthenticateUser(users, hasher, encrypter),
      inject: [UsersRepository, HashComparer, Encrypter],
    },
    // Order matters: authenticate first, then check roles.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}
