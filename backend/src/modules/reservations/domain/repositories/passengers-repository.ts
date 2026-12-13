import type { Passenger } from '../entities/passenger.js';

export abstract class PassengersRepository {
  abstract findById(id: string): Promise<Passenger | null>;
  abstract findMany(): Promise<Passenger[]>;
}
