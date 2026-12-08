import { useCallback } from 'react';
import { useRouter } from 'next/router';

/** the query params the staking page's modals live in */
export const MODAL_PARAM = {
  faq: 'faq',
  claim: 'claim',
} as const;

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
  const router = useRouter();
  const raw = router.query[key];
  const current = typeof raw === 'string' ? raw : undefined;
  const isOpen = current !== undefined;

  const write = useCallback(
    (next: string | undefined, method: 'push' | 'replace') => {
      const { [key]: _, ...rest } = router.query;
      const query = next === undefined ? rest : { ...rest, [key]: next };
      // a cancelled route is no error
      void router[method]({ pathname: router.pathname, query }, undefined, {
        shallow: true,
        scroll: false,
      }).catch(() => {});
    },
    [router, key],
  );

  const open = useCallback(
    (next = '') => write(next, isOpen ? 'replace' : 'push'),
    [isOpen, write],
  );
  const close = useCallback(() => write(undefined, 'replace'), [write]);

  return { isOpen, value: current || undefined, open, close };
};
