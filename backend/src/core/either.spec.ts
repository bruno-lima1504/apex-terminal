import { describe, expect, test } from 'vitest';
import { left, right } from './either.js';

describe('Either', () => {
  test('a right value is recognised as success and exposes its value', () => {
    const result = right<string, number>(42);

    expect(result.isRight()).toBe(true);
    expect(result.isLeft()).toBe(false);
    expect(result.value).toBe(42);
  });

  test('a left value is recognised as failure and exposes its error', () => {
    const result = left<string, number>('failure');

    expect(result.isLeft()).toBe(true);
    expect(result.isRight()).toBe(false);
    expect(result.value).toBe('failure');
  });
});
