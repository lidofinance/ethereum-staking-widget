import { Suspense, type PropsWithChildren } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { toast } from '@lidofinance/lido-app-ui';

const reportOpenError = (error: unknown) => {
  console.error('[lend] form could not open', error);
  toast(
    {
      title: 'Could not open the form. Reload the page and try again.',
      status: 'error',
    },
    { id: 'lend-form-open', assertive: true },
  );
};

type FormModalBoundaryProps = PropsWithChildren<{
  /** changes with every opening, so each one tries again */
  openingKey: unknown;
}>;

/**
 * Around a form modal that loads on its first opening. A modal that cannot
 * load or render leaves the page as it is and tells the user.
 */
export const FormModalBoundary = ({
  openingKey,
  children,
}: FormModalBoundaryProps) => (
  <ErrorBoundary
    fallback={null}
    onError={reportOpenError}
    resetKeys={[openingKey]}
  >
    <Suspense fallback={null}>{children}</Suspense>
  </ErrorBoundary>
);
