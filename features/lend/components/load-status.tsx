import { Button, MessageBox } from '@lidofinance/lido-app-ui';

type LoadStatusProps = { onRetry: () => void };

export const LoadError = ({ onRetry }: LoadStatusProps) => (
  <MessageBox
    variant="error"
    role="alert"
    action={
      <Button size="small" onClick={onRetry}>
        Try again
      </Button>
    }
  >
    Couldn&apos;t load market data.
  </MessageBox>
);
