import { useEffect, useState } from 'react';
import { useRouteError } from 'react-router';
import { Spinner, Stack } from '@lidofinance/lido-app-ui';

import { ErrorBoundaryFallback } from 'shared/components/error-boundary';
import {
  canReloadForMissingChunk,
  markMissingChunkReload,
} from 'shared/missing-chunk';

const getSessionStore = () => window.sessionStorage;

// A reload keeps this page until the new one answers. If the page is still
// here after this time, the reload did not happen, and the error page shows.
const RELOAD_WAIT_MS = 15_000;

type PageLoadErrorProps = { error: unknown };

/**
 * A page that could not load. After a deploy the page chunks of the build
 * an open tab runs are gone from the server. The URL is already the one of
 * the new page, so one reload opens it on the current build. A loader shows
 * meanwhile: an error page before a working page would read as a failure.
 */
export const PageLoadError = ({ error }: PageLoadErrorProps) => {
  // true from the first render for an error a reload can fix: no error
  // page shows before the reload starts
  const [isReloading, setIsReloading] = useState(() =>
    canReloadForMissingChunk({
      error,
      isOnline: window.navigator.onLine,
      getStore: getSessionStore,
      now: Date.now(),
    }),
  );

  useEffect(() => {
    // decided again for every error: the cooldown may have started since
    const canReload = canReloadForMissingChunk({
      error,
      isOnline: window.navigator.onLine,
      getStore: getSessionStore,
      now: Date.now(),
    });
    if (!canReload || !markMissingChunkReload(getSessionStore, Date.now())) {
      setIsReloading(false);
      console.error('[router] page load error', error);
      return;
    }
    setIsReloading(true);
    window.location.reload();
    const reloadTimeout = setTimeout(
      () => setIsReloading(false),
      RELOAD_WAIT_MS,
    );
    return () => clearTimeout(reloadTimeout);
  }, [error]);

  if (!isReloading) return <ErrorBoundaryFallback />;
  return (
    <Stack align="center" justify="center" role="status" aria-label="Loading">
      <Spinner size="md" decorative />
    </Stack>
  );
};

/** the same for an error the router reports, e.g. from a loader */
export const RouteErrorBoundary = () => (
  <PageLoadError error={useRouteError()} />
);
