import { type Either, left, right } from '@src/core/either.js';
import { Entity } from '@src/core/entities/entity.js';
import { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import { SlotUnavailableError } from '@src/modules/reservations/domain/reservation/enterprise/errors/slot-unavailable.error.js';

export const SlotType = {
  VIP_LOUNGE: 'VIP_LOUNGE',
  HANGAR: 'HANGAR',
  BOARDING_GATE: 'BOARDING_GATE',
  GROUND_SERVICE: 'GROUND_SERVICE',
} as const;

export type SlotType = (typeof SlotType)[keyof typeof SlotType];

interface SlotProps {
  name: string;
  type: SlotType;
  active: boolean;
}

/** A bookable resource of the terminal: a VIP lounge, a hangar, a gate... */
export class Slot extends Entity<SlotProps> {
  static create(props: SlotProps, id?: UniqueEntityId): Slot {
    return new Slot(props, id);
  }

  get name(): string {
    return this.props.name;
  }

  get type(): SlotType {
    return this.props.type;
  }

  get active(): boolean {
    return this.props.active;
  }

  ensureBookable(): Either<SlotUnavailableError, void> {
    if (!this.props.active) {
      return left(new SlotUnavailableError(this.id.toString()));
    }
    return right(undefined);
  }
}
