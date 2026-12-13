import type { Passenger } from '@src/modules/reservations/domain/reservation/enterprise/entities/passenger.js';

export abstract class PassengersRepository {
  abstract findById(id: string): Promise<Passenger | null>;
  abstract findMany(): Promise<Passenger[]>;
}
