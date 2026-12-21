import { Button } from '@lidofinance/lido-app-ui';

export type TryAgainButtonProps = {
  onClick: () => void;
  disabled?: boolean;
};

/** retries the failed step */
export const TryAgainButton = ({ onClick, disabled }: TryAgainButtonProps) => (
  <Button
    fullWidth
    onClick={onClick}
    disabled={disabled}
    dataTestId={{ root: 'txTryAgainBtn' }}
  >
    Try again
  </Button>
);
