import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

import { getSingleQueryParam } from 'utils/get-single-query-param';

export type ModalRoutingState = {
  /** `?key` or `?key=<value>` is in the URL */
  isOpen: boolean;
  /** `?key=<value>`; undefined for a bare `?key` */
  value?: string;
  /** a history entry: Back closes it; when open, swaps the value in place */
  open: (value?: string) => void;
  /** in place: browser navigation does not bring a closed modal back */
  close: () => void;
};

/** a modal's open state in the URL query, under `key` */
export const useModalRoutingState = (key: string): ModalRoutingState => {
  const [searchParams, setSearchParams] = useSearchParams();
  const current = getSingleQueryParam(searchParams, key);
  const isOpen = current !== undefined;

  const write = useCallback(
    (next: string | undefined, shouldReplace: boolean) =>
      setSearchParams(
        (params) => {
          const nextParams = new URLSearchParams(params);
          if (next === undefined) nextParams.delete(key);
          else nextParams.set(key, next);
          return nextParams;
        },
        { replace: shouldReplace, preventScrollReset: true },
      ),
    [setSearchParams, key],
  );

  const open = useCallback((next = '') => write(next, isOpen), [isOpen, write]);
  const close = useCallback(() => write(undefined, true), [write]);

  return { isOpen, value: current || undefined, open, close };
};
