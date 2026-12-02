import { useCallback, useEffect } from 'react';
import { useRouter } from 'next/router';

import { config } from 'config';

const FAQ_PARAM = 'faq';
// `#faq` of old links: the FAQ itself, no entry
const LEGACY_FAQ_ANCHOR = 'faq';

// history entry the FAQ's open pushed (Next's state key); closing on it
// steps back instead of leaving a closed duplicate behind
let openedHistoryKey: string | undefined;
const historyKey = (): string | undefined => window.history.state?.key;

type LegacyAnchors = Readonly<Record<string, string>>;

/** `?faq` value of an old `#anchor` link; undefined when it is no FAQ link */
export const legacyFaqValue = (
  hash: string,
  legacyAnchors: LegacyAnchors,
): string | undefined => {
  const anchor = hash.replace(/^#/, '');
  if (anchor === LEGACY_FAQ_ANCHOR) return '';
  // own keys only: `#constructor` must not resolve through the prototype
  return Object.hasOwn(legacyAnchors, anchor)
    ? legacyAnchors[anchor]
    : undefined;
};

type UseFaqParamArgs = {
  /** old `#anchor` links of entries, by anchor: the entry id they open */
  legacyAnchors?: LegacyAnchors;
};

/**
 * The FAQ's state in the URL: `?faq` open, `?faq=<entry>` with that entry.
 * Opening adds a history entry, so Back closes it; with `legacyAnchors`,
 * old `#anchor` links open their entry and are rewritten to the param
 */
export const useFaqParam = ({ legacyAnchors }: UseFaqParamArgs = {}) => {
  const router = useRouter();
  const raw = router.query[FAQ_PARAM];
  const value = typeof raw === 'string' ? raw : undefined;

  const write = useCallback(
    (next: string | undefined, method: 'push' | 'replace') => {
      const { [FAQ_PARAM]: _, ...rest } = router.query;
      const query = next === undefined ? rest : { ...rest, [FAQ_PARAM]: next };
      // a cancelled route is no error
      return router[method]({ pathname: router.pathname, query }, undefined, {
        shallow: true,
        scroll: false,
      }).catch(() => false);
    },
    [router],
  );

  // hash links are routes in IPFS: no old anchors there
  useEffect(() => {
    if (!legacyAnchors || !router.isReady || config.ipfsMode) return;
    const applyLegacyAnchor = () => {
      const legacy = legacyFaqValue(window.location.hash, legacyAnchors);
      if (legacy !== undefined) void write(legacy, 'replace');
    };
    applyLegacyAnchor();
    window.addEventListener('hashchange', applyLegacyAnchor);
    return () => window.removeEventListener('hashchange', applyLegacyAnchor);
  }, [legacyAnchors, router.isReady, write]);

  const open = useCallback(
    async (entry?: string) => {
      // already open: switch the entry in place
      if (value !== undefined) {
        await write(entry ?? '', 'replace');
        return;
      }
      if (await write(entry ?? '', 'push')) openedHistoryKey = historyKey();
    },
    [value, write],
  );

  const close = useCallback(() => {
    if (openedHistoryKey !== undefined && openedHistoryKey === historyKey()) {
      openedHistoryKey = undefined;
      router.back();
      return;
    }
    void write(undefined, 'replace');
  }, [router, write]);

  // no history entry per entry toggle
  const selectEntry = useCallback(
    (entry: string | null) => void write(entry ?? '', 'replace'),
    [write],
  );

  return {
    isOpen: value !== undefined,
    /** the open entry; null for none */
    entry: value || null,
    open,
    close,
    selectEntry,
  };
};
