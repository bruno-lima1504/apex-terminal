/**
 * Base class for every business rule violation. `code` is a stable,
 * machine-readable identifier that the HTTP layer maps to a status code and
 * the frontend uses to show a clear message.
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
