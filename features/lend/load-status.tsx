import { Button, MessageBox } from '@lidofinance/lido-app-ui';

type RetryProps = { retry: () => void };

export const LoadError = ({ retry }: RetryProps) => (
  <MessageBox
    variant="error"
    role="alert"
    action={
      <Button size="small" onClick={retry}>
        Try again
      </Button>
    }
  >
    Couldn&apos;t load market data.
  </MessageBox>
);

export const StaleNotice = ({ retry }: RetryProps) => (
  <MessageBox
    variant="warning"
    role="status"
    action={
      <Button size="small" onClick={retry}>
        Refresh
      </Button>
    }
  >
    Live data is temporarily unavailable.
  </MessageBox>
);
