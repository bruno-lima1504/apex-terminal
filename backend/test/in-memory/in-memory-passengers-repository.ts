import type { Passenger } from '@src/modules/reservations/domain/reservation/enterprise/entities/passenger.js';
import { PassengersRepository } from '@src/modules/reservations/domain/reservation/application/repositories/passengers-repository.js';

export class InMemoryPassengersRepository extends PassengersRepository {
  items: Passenger[] = [];

  async findById(id: string): Promise<Passenger | null> {
    return (
      this.items.find((passenger) => passenger.id.toString() === id) ?? null
    );
  }

  async findMany(): Promise<Passenger[]> {
    return [...this.items];
  }
}
