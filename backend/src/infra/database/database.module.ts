import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

/** Shared Prisma connection, used by the repositories of every module. */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
