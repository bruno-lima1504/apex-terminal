import { Injectable } from '@nestjs/common';
import { Prisma } from '@src/generated/prisma/client.js';
import { PrismaService } from '@src/infra/database/prisma.service.js';
import type { Reservation } from '@src/modules/reservations/domain/reservation/enterprise/entities/reservation.js';
import { SlotAlreadyBookedError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/slot-already-booked.error.js';
import {
  type Paginated,
  type Pagination,
  type ReservationFilters,
  ReservationsRepository,
} from '@src/modules/reservations/domain/reservation/application/repositories/reservations-repository.js';
import type { ReservationDetails } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-details.js';
import { ACTIVE_STATUSES } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-status.js';
import { PrismaReservationMapper } from '@src/modules/reservations/infra/database/mappers/prisma-reservation.mapper.js';

/** Name of the partial unique index declared in schema.prisma. */
const ACTIVE_SLOT_CONSTRAINT = 'reservations_active_slot_key';

const withRelations = { slot: true, passenger: true } as const;

@Injectable()
export class PrismaReservationsRepository extends ReservationsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findById(id: string): Promise<Reservation | null> {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
    });
    return reservation ? PrismaReservationMapper.toDomain(reservation) : null;
  }

  async findDetailsById(id: string): Promise<ReservationDetails | null> {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
      include: withRelations,
    });
    return reservation ? PrismaReservationMapper.toDetails(reservation) : null;
  }

  async findManyDetails(
    filters: ReservationFilters,
    { page, perPage }: Pagination,
  ): Promise<Paginated<ReservationDetails>> {
    const where: Prisma.ReservationWhereInput = {
      status: filters.status,
      slotId: filters.slotId,
      scheduledAt: { gte: filters.scheduledFrom, lt: filters.scheduledUntil },
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.reservation.findMany({
        where,
        include: withRelations,
        orderBy: { scheduledAt: 'asc' },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      this.prisma.reservation.count({ where }),
    ]);

    return {
      items: items.map((item) => PrismaReservationMapper.toDetails(item)),
      total,
    };
  }

  async existsActiveInSlot(
    slotId: string,
    scheduledAt: Date,
  ): Promise<boolean> {
    const count = await this.prisma.reservation.count({
      where: { slotId, scheduledAt, status: { in: [...ACTIVE_STATUSES] } },
    });
    return count > 0;
  }

  async create(reservation: Reservation): Promise<void> {
    const data = PrismaReservationMapper.toPrisma(reservation);
    await this.persist(reservation, () =>
      this.prisma.reservation.create({ data }),
    );
  }

  async save(reservation: Reservation): Promise<void> {
    // Status is the only attribute that changes after creation.
    await this.persist(reservation, () =>
      this.prisma.reservation.update({
        where: { id: reservation.id.toString() },
        data: { status: reservation.status },
      }),
    );
  }

  /** Translates a violation of the partial unique index into the domain error. */
  private async persist(
    reservation: Reservation,
    write: () => Promise<unknown>,
  ): Promise<void> {
    try {
      await write();
    } catch (error) {
      if (isActiveSlotViolation(error)) {
        throw new SlotAlreadyBookedError(
          reservation.slotId.toString(),
          reservation.scheduledAt.value,
        );
      }
      throw error;
    }
  }
}

function isActiveSlotViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002' &&
    JSON.stringify(error.meta ?? {}).includes(ACTIVE_SLOT_CONSTRAINT)
  );
}
