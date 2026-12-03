import { useEffect } from 'react';
import { useRouter } from 'next/router';

import { config } from 'config';
import { editQueryParams } from 'shared/hooks/use-query-values-form';

import { MODAL_PARAM, useModalRoutingState } from './use-modal-routing-state';

// `#faq` of old links: the FAQ itself, no entry
const LEGACY_FAQ_ANCHOR = 'faq';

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
 * The FAQ's state in the URL: `?faq` open, `?faq=<entry>` with that entry
 * (see `useModalRoutingState`); with `legacyAnchors`, old `#anchor` links
 * open their entry and are rewritten to the param
 */
export const useFaqParam = ({ legacyAnchors }: UseFaqParamArgs = {}) => {
  const router = useRouter();

  // hash links are routes in IPFS: no old anchors there
  useEffect(() => {
    if (!legacyAnchors || !router.isReady || config.ipfsMode) return;
    const applyLegacyAnchor = () => {
      const legacy = legacyFaqValue(window.location.hash, legacyAnchors);
      // with the form's link param drops of the same render, in one replace
      if (legacy !== undefined)
        editQueryParams(router, { set: { [MODAL_PARAM.faq]: legacy } });
    };
    applyLegacyAnchor();
    window.addEventListener('hashchange', applyLegacyAnchor);
    return () => window.removeEventListener('hashchange', applyLegacyAnchor);
  }, [legacyAnchors, router, router.isReady]);

  return useModalRoutingState(MODAL_PARAM.faq);
};
