import { useEffect, useState } from 'react';
import { useRouteError } from 'react-router';

import { ErrorBoundaryFallback } from 'shared/components/error-boundary';

import { claimMissingChunkReload, isMissingChunkError } from './missing-chunk';

type PageLoadErrorProps = { error: unknown };

/**
 * A page that could not load. After a deploy the page chunks of the build
 * an open tab runs are gone from the server. The URL is already the one of
 * the new page, so one reload gets the current build and opens that page.
 * Any other error shows the error page.
 */
export const PageLoadError = ({ error }: PageLoadErrorProps) => {
  // decided once per error: a render must not claim the reload again
  const [isReloading] = useState(
    () =>
      isMissingChunkError(error) &&
      claimMissingChunkReload(window.sessionStorage, Date.now()),
  );

  useEffect(() => {
    if (isReloading) window.location.reload();
    else console.error('[router] page load error', error);
  }, [isReloading, error]);

  return isReloading ? null : <ErrorBoundaryFallback />;
};

/** the same for an error the router reports, e.g. from a loader */
export const RouteErrorBoundary = () => (
  <PageLoadError error={useRouteError()} />
);
