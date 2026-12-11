import { useMemo } from 'react';

/**
 * A call superseded by a newer one resolves with the newest result.
 * react-hook-form applies resolver results in finish order: a slow stale
 * validation would otherwise put back an old error.
 */
export const withLatestResult = <TArgs extends unknown[], TResult>(
  run: (...args: TArgs) => TResult | Promise<TResult>,
) => {
  let latest: Promise<Awaited<TResult>> | undefined;

  return async (...args: TArgs): Promise<Awaited<TResult>> => {
    let current = Promise.resolve(run(...args));
    latest = current;
    let result = await current;
    while (latest !== undefined && latest !== current) {
      current = latest;
      result = await current;
    }
    return result;
  };
};

/** one per form instance: the latest call is tracked per returned function */
export const useLatestResolver = <TArgs extends unknown[], TResult>(
  resolver: (...args: TArgs) => TResult | Promise<TResult>,
) => useMemo(() => withLatestResult(resolver), [resolver]);
