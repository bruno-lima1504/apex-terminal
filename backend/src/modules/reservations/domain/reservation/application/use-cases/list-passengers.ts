import { type Either, right } from '@src/core/either.js';
import type { Passenger } from '@src/modules/reservations/domain/reservation/enterprise/entities/passenger.js';
import type { PassengersRepository } from '@src/modules/reservations/domain/reservation/application/repositories/passengers-repository.js';

export class ListPassengers {
  constructor(private readonly passengersRepository: PassengersRepository) {}

  async execute(): Promise<Either<never, { passengers: Passenger[] }>> {
    return right({ passengers: await this.passengersRepository.findMany() });
  }
}
