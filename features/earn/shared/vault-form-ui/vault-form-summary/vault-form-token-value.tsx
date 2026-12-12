import { Skeleton, Typography } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters/format-token';
import type { TokenSymbol } from 'consts/tokens';
import { getTokenDecimals } from 'utils/token-decimals';

import { VaultTokenIcon } from '../vault-token-icon';
import { useVaultFormError } from '../use-vault-form-error';
import { RowValue } from './styles';

type VaultFormTokenValueProps = {
  symbol: TokenSymbol;
  // without an amount only the token is shown, also for an invalid amount
  amount?: bigint | null;
  isLoading?: boolean;
  testId?: string;
};

export const VaultFormTokenValue = ({
  symbol,
  amount,
  isLoading,
  testId,
}: VaultFormTokenValueProps) => {
  // an invalid amount has no estimate
  const { field: amountError } = useVaultFormError();
  const shownAmount = amountError ? undefined : amount;

  return (
    <RowValue>
      <VaultTokenIcon token={symbol} />
      {isLoading && !amountError ? (
        <Skeleton variant="text" width="6em" />
      ) : (
        <Typography
          as="span"
          variant="body"
          weight="semibold"
          data-testid={testId}
        >
          <FormatToken
            trimEllipsis
            // a zero amount shows only the token
            amount={shownAmount || undefined}
            symbol={symbol}
            decimals={getTokenDecimals(symbol)}
            fallback={symbol}
          />
        </Typography>
      )}
    </RowValue>
  );
};
