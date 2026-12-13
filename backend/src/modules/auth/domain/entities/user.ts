import { Entity } from '@src/core/entities/entity.js';
import type { UniqueEntityId } from '@src/core/entities/unique-entity-id.js';
import type { Role } from '@src/core/auth/role.js';

interface UserProps {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

/** A terminal operator who signs in to the system. */
export class User extends Entity<UserProps> {
  static create(props: UserProps, id?: UniqueEntityId): User {
    return new User(props, id);
  }

  get name(): string {
    return this.props.name;
  }

  get email(): string {
    return this.props.email;
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  get role(): Role {
    return this.props.role;
  }
}
