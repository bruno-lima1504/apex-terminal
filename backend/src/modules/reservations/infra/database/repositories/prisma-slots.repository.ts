import { Injectable } from '@nestjs/common';
import { PrismaService } from '@src/infra/database/prisma.service.js';
import type { Slot } from '@src/modules/reservations/domain/reservation/enterprise/entities/slot.js';
import { SlotsRepository } from '@src/modules/reservations/domain/reservation/application/repositories/slots-repository.js';
import { PrismaSlotMapper } from '@src/modules/reservations/infra/database/mappers/prisma-slot.mapper.js';

@Injectable()
export class PrismaSlotsRepository extends SlotsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findById(id: string): Promise<Slot | null> {
    const slot = await this.prisma.slot.findUnique({ where: { id } });
    return slot ? PrismaSlotMapper.toDomain(slot) : null;
  }

  async findMany(): Promise<Slot[]> {
    const slots = await this.prisma.slot.findMany({ orderBy: { name: 'asc' } });
    return slots.map((slot) => PrismaSlotMapper.toDomain(slot));
  }
}
