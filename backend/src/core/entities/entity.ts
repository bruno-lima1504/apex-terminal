import { UniqueEntityId } from './unique-entity-id.js';

export abstract class Entity<Props> {
  protected constructor(
    protected props: Props,
    private readonly _id: UniqueEntityId = new UniqueEntityId(),
  ) {}

  get id(): UniqueEntityId {
    return this._id;
  }

  equals(other: Entity<unknown>): boolean {
    return this === other || this._id.equals(other._id);
  }
}
