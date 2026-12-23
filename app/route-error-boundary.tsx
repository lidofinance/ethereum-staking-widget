import { useEffect, useState } from 'react';
import { useRouteError } from 'react-router';

import { ErrorBoundaryFallback } from 'shared/components/error-boundary';

import {
  canReloadForMissingChunk,
  markMissingChunkReload,
} from './missing-chunk';

const getSessionStore = () => window.sessionStorage;

type PageLoadErrorProps = { error: unknown };

/**
 * A page that could not load. After a deploy the page chunks of the build
 * an open tab runs are gone from the server. The URL is already the one of
 * the new page, so one reload gets the current build and opens that page.
 * The error page shows meanwhile, and stays when the reload does not happen.
 */
export const PageLoadError = ({ error }: PageLoadErrorProps) => {
  // decided once per error; the mark is written by the effect
  const [canReload] = useState(() =>
    canReloadForMissingChunk({
      error,
      isOnline: window.navigator.onLine,
      getStore: getSessionStore,
      now: Date.now(),
    }),
  );

  useEffect(() => {
    if (canReload && markMissingChunkReload(getSessionStore, Date.now())) {
      window.location.reload();
      return;
    }
    console.error('[router] page load error', error);
  }, [canReload, error]);

  return <ErrorBoundaryFallback />;
};

/** the same for an error the router reports, e.g. from a loader */
export const RouteErrorBoundary = () => (
  <PageLoadError error={useRouteError()} />
);
