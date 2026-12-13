import type DomainEvent from './domain-event.js';

export type EventCallback<T extends DomainEvent = DomainEvent> = (
  event: T,
) => Promise<void> | void;

/**
 * Plain TypeScript mediator (no framework): handlers register a callback by
 * event name and use cases notify every registered handler. It lives in
 * `core` so the domain layer can depend on it without touching infra.
 */
export default class Mediator {
  private readonly handlers: { eventName: string; callback: EventCallback }[] =
    [];

  register<T extends DomainEvent>(
    eventName: string,
    callback: EventCallback<T>,
  ): void {
    this.handlers.push({ eventName, callback: callback as EventCallback });
  }

  async notifyAll(event: DomainEvent): Promise<void> {
    for (const handler of this.handlers) {
      if (handler.eventName === event.eventName) {
        await handler.callback(event);
      }
    }
  }
}
