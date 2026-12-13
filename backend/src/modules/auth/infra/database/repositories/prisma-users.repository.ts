import { Injectable } from '@nestjs/common';
import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import { PrismaService } from '@src/infra/database/prisma.service.js';
import { User } from '@src/modules/auth/domain/auth/enterprise/entities/user.js';
import { UsersRepository } from '@src/modules/auth/domain/auth/application/repositories/users-repository.js';

@Injectable()
export class PrismaUsersRepository extends UsersRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findByEmail(email: string): Promise<User | null> {
    const raw = await this.prisma.user.findUnique({ where: { email } });
    if (!raw) return null;
    return User.create(
      {
        name: raw.name,
        email: raw.email,
        passwordHash: raw.passwordHash,
        role: raw.role,
      },
      new UniqueEntityId(raw.id),
    );
  }
}
