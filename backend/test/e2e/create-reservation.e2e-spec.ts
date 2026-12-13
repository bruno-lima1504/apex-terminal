import type { INestApplication } from '@nestjs/common';
import type { PrismaService } from '@src/infra/database/prisma.service.js';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import {
  createApp,
  createSlotAndPassenger,
  futureSlotTime,
  signIn,
} from './helpers.js';

describe('POST /reservations (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    ({ app, prisma } = await createApp());
  });

  afterAll(async () => {
    await app.close();
  });

  test('creates a PENDING reservation for the signed-in user and persists it', async () => {
    const { userId, accessToken } = await signIn(app, prisma, 'AGENT');
    const { slot, passenger } = await createSlotAndPassenger(prisma);
    const scheduledAt = futureSlotTime();

    const response = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        slotId: slot.id,
        passengerId: passenger.id,
        scheduledAt: scheduledAt.toISOString(),
      });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      status: 'PENDING',
      slotId: slot.id,
      passengerId: passenger.id,
      createdBy: userId,
      scheduledAt: scheduledAt.toISOString(),
    });
    const stored = await prisma.reservation.findUnique({
      where: { id: response.body.id },
    });
    expect(stored).toMatchObject({
      status: 'PENDING',
      createdById: userId,
      scheduledAt,
    });
  });

  test('rejects an invalid body with 400 VALIDATION_ERROR listing each failing field', async () => {
    const { accessToken } = await signIn(app, prisma, 'AGENT');

    const response = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ slotId: 'not-a-uuid', scheduledAt: 'tomorrow' });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
    });
    expect(
      response.body.errors.map((error: { field: string }) => error.field),
    ).toEqual(expect.arrayContaining(['slotId', 'passengerId', 'scheduledAt']));
    expect(response.body.errors[0].message).toEqual(expect.any(String));
  });

  test('rejects a time that is not on the hour with 422 INVALID_SLOT_TIME', async () => {
    const { accessToken } = await signIn(app, prisma, 'AGENT');
    const { slot, passenger } = await createSlotAndPassenger(prisma);
    const halfPast = new Date(futureSlotTime().getTime() + 30 * 60 * 1000);

    const response = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        slotId: slot.id,
        passengerId: passenger.id,
        scheduledAt: halfPast.toISOString(),
      });

    expect(response.status).toBe(422);
    expect(response.body.code).toBe('INVALID_SLOT_TIME');
  });

  test('rejects a VIEWER, who is read-only, with 403 and creates nothing', async () => {
    const { accessToken } = await signIn(app, prisma, 'VIEWER');
    const { slot, passenger } = await createSlotAndPassenger(prisma);

    const response = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        slotId: slot.id,
        passengerId: passenger.id,
        scheduledAt: futureSlotTime().toISOString(),
      });

    expect(response.status).toBe(403);
    expect(response.body.code).toBe('FORBIDDEN');
    expect(await prisma.reservation.count({ where: { slotId: slot.id } })).toBe(
      0,
    );
  });

  test('rejects requests without an access token with 401 UNAUTHORIZED', async () => {
    const response = await request(app.getHttpServer())
      .post('/reservations')
      .send({});

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
  });
});
