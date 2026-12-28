import { ErrorBoundary } from 'react-error-boundary';
import { EmptyState } from '@lidofinance/lido-app-ui';

import { FallbackContainer } from './styles';

const Fallback = () => (
  <FallbackContainer>
    <EmptyState
      title="DEX temporarily unavailable"
      description="This feature relies on an external provider that is currently not responding. Please refresh the page or try again later."
    />
  </FallbackContainer>
);

export const DexOptionErrorBoundary = ({
  children,
}: React.PropsWithChildren) => {
  return <ErrorBoundary FallbackComponent={Fallback}>{children}</ErrorBoundary>;
};
