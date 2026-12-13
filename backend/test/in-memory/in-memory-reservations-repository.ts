import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import { Reservation } from '@src/modules/reservations/domain/reservation/enterprise/entities/reservation.js';
import { SlotAlreadyBookedError } from '@src/modules/reservations/domain/reservation/application/use-cases/errors/slot-already-booked.error.js';
import {
  type Paginated,
  type Pagination,
  type ReservationFilters,
  ReservationsRepository,
} from '@src/modules/reservations/domain/reservation/application/repositories/reservations-repository.js';
import type { ReservationDetails } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-details.js';
import {
  ACTIVE_STATUSES,
  type ReservationStatus,
} from '@src/modules/reservations/domain/reservation/enterprise/value-objects/reservation-status.js';
import { SlotTime } from '@src/modules/reservations/domain/reservation/enterprise/value-objects/slot-time.js';
import type { InMemoryPassengersRepository } from './in-memory-passengers-repository.js';
import type { InMemorySlotsRepository } from './in-memory-slots-repository.js';

/** Stored as plain records, like a database row, so loaded aggregates are copies. */
interface ReservationRecord {
  id: string;
  slotId: string;
  passengerId: string;
  createdBy: string;
  scheduledAt: Date;
  status: ReservationStatus;
  createdAt: Date;
}

export class InMemoryReservationsRepository extends ReservationsRepository {
  records: ReservationRecord[] = [];

  constructor(
    private readonly slots: InMemorySlotsRepository,
    private readonly passengers: InMemoryPassengersRepository,
  ) {
    super();
  }

  async findById(id: string): Promise<Reservation | null> {
    const record = this.records.find((item) => item.id === id);
    return record ? toDomain(record) : null;
  }

  async findDetailsById(id: string): Promise<ReservationDetails | null> {
    const record = this.records.find((item) => item.id === id);
    return record ? this.toDetails(record) : null;
  }

  async findManyDetails(
    filters: ReservationFilters,
    { page, perPage }: Pagination,
  ): Promise<Paginated<ReservationDetails>> {
    const matching = this.records
      .filter((item) => !filters.status || item.status === filters.status)
      .filter((item) => !filters.slotId || item.slotId === filters.slotId)
      .filter(
        (item) =>
          !filters.scheduledFrom || item.scheduledAt >= filters.scheduledFrom,
      )
      .filter(
        (item) =>
          !filters.scheduledUntil || item.scheduledAt < filters.scheduledUntil,
      )
      .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());

    const pageItems = matching.slice((page - 1) * perPage, page * perPage);
    return {
      items: await Promise.all(pageItems.map((item) => this.toDetails(item))),
      total: matching.length,
    };
  }

  async existsActiveInSlot(
    slotId: string,
    scheduledAt: Date,
  ): Promise<boolean> {
    return this.records.some(
      (item) =>
        item.slotId === slotId &&
        item.scheduledAt.getTime() === scheduledAt.getTime() &&
        ACTIVE_STATUSES.includes(item.status),
    );
  }

  async create(reservation: Reservation): Promise<void> {
    const record = toRecord(reservation);
    this.enforceSingleActivePerSlot(record);
    this.records.push(record);
  }

  async save(reservation: Reservation): Promise<void> {
    const record = toRecord(reservation);
    this.enforceSingleActivePerSlot(record);
    const index = this.records.findIndex((item) => item.id === record.id);
    this.records[index] = record;
  }

  /** Mirrors the partial unique index of the real database. */
  private enforceSingleActivePerSlot(record: ReservationRecord): void {
    if (!ACTIVE_STATUSES.includes(record.status)) return;
    const conflict = this.records.some(
      (item) =>
        item.id !== record.id &&
        item.slotId === record.slotId &&
        item.scheduledAt.getTime() === record.scheduledAt.getTime() &&
        ACTIVE_STATUSES.includes(item.status),
    );
    if (conflict)
      throw new SlotAlreadyBookedError(record.slotId, record.scheduledAt);
  }

  private async toDetails(
    record: ReservationRecord,
  ): Promise<ReservationDetails> {
    const slot = await this.slots.findById(record.slotId);
    const passenger = await this.passengers.findById(record.passengerId);
    if (!slot || !passenger) throw new Error('Inconsistent in-memory data');
    return {
      id: record.id,
      status: record.status,
      scheduledAt: record.scheduledAt,
      createdAt: record.createdAt,
      createdBy: record.createdBy,
      slot: { id: record.slotId, name: slot.name, type: slot.type },
      passenger: {
        id: record.passengerId,
        fullName: passenger.fullName,
        category: passenger.category,
      },
    };
  }
}

function toRecord(reservation: Reservation): ReservationRecord {
  return {
    id: reservation.id.toString(),
    slotId: reservation.slotId.toString(),
    passengerId: reservation.passengerId.toString(),
    createdBy: reservation.createdBy.toString(),
    scheduledAt: reservation.scheduledAt.value,
    status: reservation.status,
    createdAt: reservation.createdAt,
  };
}

function toDomain(record: ReservationRecord): Reservation {
  return Reservation.restore(
    {
      slotId: new UniqueEntityId(record.slotId),
      passengerId: new UniqueEntityId(record.passengerId),
      createdBy: new UniqueEntityId(record.createdBy),
      scheduledAt: SlotTime.restore(record.scheduledAt),
      status: record.status,
      createdAt: record.createdAt,
    },
    new UniqueEntityId(record.id),
  );
}
