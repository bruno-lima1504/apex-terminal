import { describe, expect, test, vi } from 'vitest';
import type DomainEvent from './domain-event.js';
import Mediator from './mediator.js';

class SomethingHappened implements DomainEvent {
  readonly eventName = 'somethingHappened';
  constructor(readonly payload: string) {}
}

describe('Mediator', () => {
  test('notifies every callback registered for the event name', async () => {
    const mediator = new Mediator();
    const first = vi.fn();
    const second = vi.fn();
    mediator.register('somethingHappened', first);
    mediator.register('somethingHappened', second);

    const event = new SomethingHappened('data');
    await mediator.notifyAll(event);

    expect(first).toHaveBeenCalledWith(event);
    expect(second).toHaveBeenCalledWith(event);
  });

  test('does not notify callbacks registered for other events', async () => {
    const mediator = new Mediator();
    const unrelated = vi.fn();
    mediator.register('somethingElse', unrelated);

    await mediator.notifyAll(new SomethingHappened('data'));

    expect(unrelated).not.toHaveBeenCalled();
  });

  test('waits for asynchronous callbacks before resolving', async () => {
    const mediator = new Mediator();
    const calls: string[] = [];
    mediator.register('somethingHappened', async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      calls.push('handled');
    });

    await mediator.notifyAll(new SomethingHappened('data'));

    expect(calls).toEqual(['handled']);
  });
});
