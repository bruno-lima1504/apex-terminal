import { randomUUID } from 'node:crypto';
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

describe('Slot conflict under concurrency (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    ({ app, prisma } = await createApp());
  });

  afterAll(async () => {
    await app.close();
  });

  async function pendingReservationsInSameSlot(
    count: number,
    createdById: string,
  ) {
    const { slot, passenger } = await createSlotAndPassenger(prisma);
    const scheduledAt = futureSlotTime();
    const ids = Array.from({ length: count }, () => randomUUID());
    await prisma.reservation.createMany({
      data: ids.map((id) => ({
        id,
        slotId: slot.id,
        passengerId: passenger.id,
        createdById,
        scheduledAt,
      })),
    });
    return { ids, slotId: slot.id, scheduledAt };
  }

  test('confirms only one of two simultaneous confirmations for the same slot; the other gets 409', async () => {
    const { userId, accessToken } = await signIn(app, prisma, 'AGENT');
    const { ids, slotId, scheduledAt } = await pendingReservationsInSameSlot(
      2,
      userId,
    );

    const responses = await Promise.all(
      ids.map((id) =>
        request(app.getHttpServer())
          .patch(`/reservations/${id}/confirm`)
          .set('Authorization', `Bearer ${accessToken}`),
      ),
    );

    const statuses = responses.map((response) => response.status);
    expect(statuses.sort((a, b) => a - b)).toEqual([200, 409]);
    expect(
      responses.find((response) => response.status === 409)?.body.code,
    ).toBe('SLOT_ALREADY_BOOKED');
    const active = await prisma.reservation.count({
      where: {
        slotId,
        scheduledAt,
        status: { in: ['CONFIRMED', 'CHECKED_IN'] },
      },
    });
    expect(active).toBe(1);
  });

  test('the database itself refuses a second active reservation for the same slot and time', async () => {
    const { userId } = await signIn(app, prisma, 'AGENT');
    const { ids } = await pendingReservationsInSameSlot(2, userId);
    await prisma.reservation.update({
      where: { id: ids[0] },
      data: { status: 'CONFIRMED' },
    });

    await expect(
      prisma.reservation.update({
        where: { id: ids[1] },
        data: { status: 'CONFIRMED' },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });
});
