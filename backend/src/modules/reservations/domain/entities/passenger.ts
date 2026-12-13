import { Entity } from '@src/core/entities/entity.js';
import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';

export const PassengerCategory = {
  VIP: 'VIP',
  CREW: 'CREW',
  SERVICE_PROVIDER: 'SERVICE_PROVIDER',
} as const;

export type PassengerCategory =
  (typeof PassengerCategory)[keyof typeof PassengerCategory];

interface PassengerProps {
  fullName: string;
  document: string;
  category: PassengerCategory;
}

/** The person the reservation is for: a VIP passenger, crew or a provider. */
export class Passenger extends Entity<PassengerProps> {
  static create(props: PassengerProps, id?: UniqueEntityId): Passenger {
    return new Passenger(props, id);
  }

  get fullName(): string {
    return this.props.fullName;
  }

  get document(): string {
    return this.props.document;
  }

  get category(): PassengerCategory {
    return this.props.category;
  }
}
