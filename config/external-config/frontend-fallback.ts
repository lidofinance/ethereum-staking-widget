import { useMemo } from 'react';
import invariant from 'tiny-invariant';

import { ManifestSchema, type ManifestKey } from './validate';
import { getLocalFallbackManifest } from './utils';
import type { ManifestEntry } from './types';

export const getFallbackedManifestEntry = (
  prefetchedManifest: unknown,
  key: ManifestKey,
): ManifestEntry => {
  const parseResult = ManifestSchema.safeParse(prefetchedManifest);
  const fallbackManifest = getLocalFallbackManifest();

  if (parseResult.success) {
    const entry = parseResult.data[key];
    if (entry) return entry;
  }

  const fallbackEntry = fallbackManifest[key];
  invariant(fallbackEntry, `Fallback manifest entry not found for key ${key}`);

  return fallbackEntry;
};

export const useFallbackManifestEntry = (
  prefetchedManifest: unknown,
  key: ManifestKey,
): ManifestEntry => {
  return useMemo(
    () => getFallbackedManifestEntry(prefetchedManifest, key),
    [prefetchedManifest, key],
  );
};
