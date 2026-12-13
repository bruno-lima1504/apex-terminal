import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  type ReservationStatus,
} from '../src/generated/prisma/client.js';
import { ScryptHasher } from '../src/modules/auth/infra/cryptography/scrypt-hasher.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

export const SEED_PASSWORD = 'apex@123';

const HOUR = 60 * 60 * 1000;

/** Next full hour (UTC) plus an offset, so seeded times are valid slots. */
function hoursFromNow(hours: number): Date {
  const nextHour = Math.ceil(Date.now() / HOUR) * HOUR;
  return new Date(nextHour + hours * HOUR);
}

async function main() {
  await prisma.reservation.deleteMany();
  await prisma.passenger.deleteMany();
  await prisma.slot.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await new ScryptHasher().hash(SEED_PASSWORD);
  const [admin, agent, viewer] = await Promise.all(
    [
      { name: 'Ana Admin', email: 'admin@apex.dev', role: 'ADMIN' as const },
      { name: 'Bruno Agente', email: 'agent@apex.dev', role: 'AGENT' as const },
      {
        name: 'Vera Viewer',
        email: 'viewer@apex.dev',
        role: 'VIEWER' as const,
      },
    ].map((user) =>
      prisma.user.create({ data: { id: randomUUID(), passwordHash, ...user } }),
    ),
  );

  const slots = await Promise.all(
    [
      { name: 'Sala VIP Atlântico', type: 'VIP_LOUNGE' as const },
      { name: 'Hangar 3', type: 'HANGAR' as const },
      { name: 'Portão Executivo B', type: 'BOARDING_GATE' as const },
      { name: 'Catering e Abastecimento', type: 'GROUND_SERVICE' as const },
      {
        name: 'Sala VIP Pacífico (em reforma)',
        type: 'VIP_LOUNGE' as const,
        active: false,
      },
    ].map((slot) =>
      prisma.slot.create({ data: { id: randomUUID(), ...slot } }),
    ),
  );

  const passengers = await Promise.all(
    [
      {
        fullName: 'Helena Prado',
        document: '111.222.333-44',
        category: 'VIP' as const,
      },
      {
        fullName: 'Ricardo Montenegro',
        document: '222.333.444-55',
        category: 'VIP' as const,
      },
      {
        fullName: 'Cmte. Laura Siqueira',
        document: '333.444.555-66',
        category: 'CREW' as const,
      },
      {
        fullName: 'Diego Furtado',
        document: '444.555.666-77',
        category: 'CREW' as const,
      },
      {
        fullName: 'SkyChef Serviços',
        document: '12.345.678/0001-90',
        category: 'SERVICE_PROVIDER' as const,
      },
    ].map((passenger) =>
      prisma.passenger.create({ data: { id: randomUUID(), ...passenger } }),
    ),
  );

  const reservations: [number, number, number, ReservationStatus, string][] = [
    // [slot, passenger, hours from now, status, created by]
    [0, 0, 6, 'PENDING', viewer.id],
    [0, 1, 6, 'CONFIRMED', agent.id],
    [1, 2, 8, 'CONFIRMED', agent.id],
    [2, 3, 2, 'CHECKED_IN', agent.id],
    [3, 4, 26, 'PENDING', viewer.id],
    [0, 1, 30, 'PENDING', admin.id],
    [1, 0, 50, 'CANCELLED', viewer.id],
    [2, 2, -20, 'COMPLETED', agent.id],
    [3, 4, -5, 'COMPLETED', admin.id],
    [0, 3, 74, 'PENDING', viewer.id],
    [2, 1, 3, 'PENDING', viewer.id],
    [1, 4, 98, 'CONFIRMED', admin.id],
  ];

  for (const [slot, passenger, hours, status, createdById] of reservations) {
    await prisma.reservation.create({
      data: {
        id: randomUUID(),
        slotId: slots[slot]!.id,
        passengerId: passengers[passenger]!.id,
        scheduledAt: hoursFromNow(hours),
        status,
        createdById,
      },
    });
  }

  console.log(
    `Seeded 3 users (password "${SEED_PASSWORD}"), ${slots.length} slots, ` +
      `${passengers.length} passengers and ${reservations.length} reservations.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
