import { useEffect } from 'react';
import { useSearchParams } from 'react-router';

import { config } from 'config';
import { useModalRoutingState } from 'shared/hooks';
import { editQueryParams } from 'shared/hooks/use-query-values-form';

const FAQ_PARAM = 'faq';
// `#faq` opens the FAQ itself, `#faq-<id>` that item
const LEGACY_FAQ_ANCHOR = 'faq';
const LEGACY_ITEM_PREFIX = 'faq-';

export type LegacyAnchors = Readonly<Record<string, string>>;

/** `?faq` value of an `#anchor` link; undefined when it is no FAQ link */
export const legacyFaqValue = (
  hash: string,
  legacyAnchors: LegacyAnchors,
): string | undefined => {
  const anchor = hash.replace(/^#/, '');
  if (anchor === LEGACY_FAQ_ANCHOR) return '';
  // own keys only: `#constructor` must not resolve through the prototype
  if (Object.hasOwn(legacyAnchors, anchor)) return legacyAnchors[anchor];
  if (anchor.startsWith(LEGACY_ITEM_PREFIX)) {
    return anchor.slice(LEGACY_ITEM_PREFIX.length) || undefined;
  }
  return undefined;
};

const NO_ANCHORS: LegacyAnchors = {};

/** `#anchor` links from outside the app open their item, rewritten to `?faq` */
export const useFaqLegacyAnchors = (legacyAnchors = NO_ANCHORS) => {
  const [, setSearchParams] = useSearchParams();

  // hash links are routes in IPFS
  useEffect(() => {
    if (config.ipfsMode) return;
    const applyLegacyAnchor = () => {
      const legacy = legacyFaqValue(window.location.hash, legacyAnchors);
      // with the form's link param drops of the same render, in one replace
      if (legacy !== undefined)
        editQueryParams(setSearchParams, { set: { [FAQ_PARAM]: legacy } });
    };
    applyLegacyAnchor();
    window.addEventListener('hashchange', applyLegacyAnchor);
    return () => window.removeEventListener('hashchange', applyLegacyAnchor);
  }, [legacyAnchors, setSearchParams]);
};

/** the FAQ's state in the URL: `?faq` open, `?faq=<id>` with that item */
export const useFaqParam = () => useModalRoutingState(FAQ_PARAM);
