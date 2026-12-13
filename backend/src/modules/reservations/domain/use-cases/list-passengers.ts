import { type Either, right } from '@src/core/either.js';
import type { Passenger } from '../entities/passenger.js';
import type { PassengersRepository } from '../repositories/passengers-repository.js';

export class ListPassengers {
  constructor(private readonly passengersRepository: PassengersRepository) {}

  async execute(): Promise<Either<never, { passengers: Passenger[] }>> {
    return right({ passengers: await this.passengersRepository.findMany() });
  }
}
