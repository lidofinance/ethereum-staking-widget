import { lazy, type ComponentType } from 'react';

import {
  canReloadForMissingChunk,
  markMissingChunkReload,
} from './missing-chunk';

type LoadOrReloadArgs<Loaded> = {
  load: () => Promise<Loaded>;
  /** starts a reload of the tab when one can fix the error; false otherwise */
  reloadFor: (error: unknown) => boolean;
};

/**
 * Loads a chunk. When it is gone after a deploy and the tab can reload,
 * the result never settles: the reload replaces the page. Any other
 * failure is thrown as it is.
 */
export const loadOrReload = async <Loaded>({
  load,
  reloadFor,
}: LoadOrReloadArgs<Loaded>): Promise<Loaded> => {
  try {
    return await load();
  } catch (error) {
    if (!reloadFor(error)) throw error;
    return new Promise<never>(() => {});
  }
};

const getSessionStore = () => window.sessionStorage;

const reloadTabFor = (error: unknown) => {
  const now = Date.now();
  const canReload = canReloadForMissingChunk({
    error,
    isOnline: window.navigator.onLine,
    getStore: getSessionStore,
    now,
  });
  if (!canReload || !markMissingChunkReload(getSessionStore, now)) return false;
  window.location.reload();
  return true;
};

/**
 * `lazy` for a component of a page. A tab opened before a deploy asks for
 * a chunk the server no longer has; one reload puts the tab on the current
 * build. The fallback of `Suspense` shows until then.
 */
export const lazyWithReload = <Props>(
  load: () => Promise<{ default: ComponentType<Props> }>,
) => lazy(() => loadOrReload({ load, reloadFor: reloadTabFor }));
