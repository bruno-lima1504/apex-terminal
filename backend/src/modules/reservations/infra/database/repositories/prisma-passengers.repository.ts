import { Injectable } from '@nestjs/common';
import { PrismaService } from '@src/infra/database/prisma.service.js';
import type { Passenger } from '@src/modules/reservations/domain/reservation/enterprise/entities/passenger.js';
import { PassengersRepository } from '@src/modules/reservations/domain/reservation/application/repositories/passengers-repository.js';
import { PrismaPassengerMapper } from '@src/modules/reservations/infra/database/mappers/prisma-passenger.mapper.js';

@Injectable()
export class PrismaPassengersRepository extends PassengersRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findById(id: string): Promise<Passenger | null> {
    const passenger = await this.prisma.passenger.findUnique({ where: { id } });
    return passenger ? PrismaPassengerMapper.toDomain(passenger) : null;
  }

  async findMany(): Promise<Passenger[]> {
    const passengers = await this.prisma.passenger.findMany({
      orderBy: { fullName: 'asc' },
    });
    return passengers.map((passenger) =>
      PrismaPassengerMapper.toDomain(passenger),
    );
  }
}
