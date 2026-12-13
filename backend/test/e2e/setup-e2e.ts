import 'dotenv/config';
import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@src/generated/prisma/client.js';
import { afterAll } from 'vitest';

/**
 * Each e2e test file runs against its own Postgres schema, created from the
 * real migrations (including the partial unique index) and dropped at the
 * end. Test files never share data and can run in parallel.
 */
const schema = `e2e_${randomUUID().replaceAll('-', '')}`;
const url = new URL(process.env.DATABASE_URL!);
url.searchParams.set('schema', schema);
process.env.DATABASE_URL = url.toString();

execSync('npx prisma migrate deploy', { env: process.env, stdio: 'ignore' });

afterAll(async () => {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
  await prisma.$disconnect();
});
