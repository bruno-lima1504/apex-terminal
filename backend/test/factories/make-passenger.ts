import type { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import {
  Passenger,
  PassengerCategory,
} from '@src/modules/reservations/domain/reservation/enterprise/entities/passenger.js';

export function makePassenger(
  override: Partial<{
    fullName: string;
    document: string;
    category: PassengerCategory;
  }> = {},
  id?: UniqueEntityId,
): Passenger {
  return Passenger.create(
    {
      fullName: 'Helena Prado',
      document: '123.456.789-00',
      category: PassengerCategory.VIP,
      ...override,
    },
    id,
  );
}
