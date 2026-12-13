import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@src/generated/prisma/client.js';
import { env } from '@src/infra/env.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    const url = new URL(env.DATABASE_URL);
    // Honour ?schema= so each e2e test file can run in an isolated schema.
    const schema = url.searchParams.get('schema') ?? 'public';
    super({
      adapter: new PrismaPg({ connectionString: env.DATABASE_URL }, { schema }),
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
