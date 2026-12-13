import { Skeleton, Typography } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters/format-token';
import { TokenChainIcon } from 'shared/components/token-chain-icon';
import { getTokenDecimals } from 'utils/token-decimals';
import { CHAINS } from 'consts/chains';

import { useVaultAmountError } from '../use-vault-amount-error';
import { RowValue } from './styles';

import type { TokenSymbol } from 'consts/tokens';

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
  const amountError = useVaultAmountError();
  const shownAmount = amountError ? undefined : amount;

  return (
    <RowValue>
      <TokenChainIcon token={symbol} chainId={CHAINS.Mainnet} size={24} />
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
