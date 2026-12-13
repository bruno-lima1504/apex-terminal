import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '@src/app.module.js';
import type { Role } from '@src/core/auth/role.js';
import { PrismaService } from '@src/infra/database/prisma.service.js';
import { ScryptHasher } from '@src/modules/auth/infra/cryptography/scrypt-hasher.js';
import request from 'supertest';

export async function createApp(): Promise<{
  app: INestApplication;
  prisma: PrismaService;
}> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

const PASSWORD = 'e2e-password';

/** Creates a user in the database and signs in through the real login endpoint. */
export async function signIn(
  app: INestApplication,
  prisma: PrismaService,
  role: Role,
): Promise<{ userId: string; accessToken: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@apex.dev`;
  const user = await prisma.user.create({
    data: {
      id: randomUUID(),
      name: role,
      email,
      role,
      passwordHash: await new ScryptHasher().hash(PASSWORD),
    },
  });
  const response = await request(app.getHttpServer())
    .post('/auth/login')
    .send({ email, password: PASSWORD })
    .expect(200);
  return { userId: user.id, accessToken: response.body.accessToken };
}

export async function createSlotAndPassenger(prisma: PrismaService) {
  const slot = await prisma.slot.create({
    data: { id: randomUUID(), name: 'Hangar 3', type: 'HANGAR' },
  });
  const passenger = await prisma.passenger.create({
    data: {
      id: randomUUID(),
      fullName: 'Helena Prado',
      document: randomUUID(),
      category: 'VIP',
    },
  });
  return { slot, passenger };
}

/** A valid slot start: on the hour, well in the future. */
export function futureSlotTime(daysAhead = 10): Date {
  const hour = 60 * 60 * 1000;
  return new Date(Math.ceil(Date.now() / hour) * hour + daysAhead * 24 * hour);
}
