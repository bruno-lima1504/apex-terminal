/**
 * Functional result type used by every use case: `Left` carries a typed
 * domain error, `Right` carries the success value. Use cases never throw
 * for expected business failures.
 */
export class Left<L, R> {
  constructor(readonly value: L) {}

  isLeft(): this is Left<L, R> {
    return true;
  }

  isRight(): this is Right<L, R> {
    return false;
  }
}

export class Right<L, R> {
  constructor(readonly value: R) {}

  isLeft(): this is Left<L, R> {
    return false;
  }

  isRight(): this is Right<L, R> {
    return true;
  }
}

export type Either<L, R> = Left<L, R> | Right<L, R>;

export const left = <L, R = never>(value: L): Either<L, R> => new Left(value);

export const right = <L = never, R = void>(value: R): Either<L, R> =>
  new Right(value);
