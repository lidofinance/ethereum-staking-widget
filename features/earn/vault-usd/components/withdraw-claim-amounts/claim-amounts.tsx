import invariant from 'tiny-invariant';
import { Stack } from '@lidofinance/lido-app-ui';

import { TxAmount } from 'shared/transaction-stage-modal';
import { getTokenDecimals } from 'utils/token-decimals';

import type { UsdVaultWithdrawClaimAmount } from '../../withdraw/claim-all-utils';

type ClaimAmountsProps = {
  amounts: UsdVaultWithdrawClaimAmount[];
};

export const ClaimAmounts = ({ amounts }: ClaimAmountsProps) => {
  // Contract: callers aggregate claimable requests by payout token, so each
  // token appears once and can be the React key
  invariant(
    new Set(amounts.map(({ token }) => token)).size === amounts.length,
    '[ClaimAmounts] tokens must be unique',
  );
  return (
    <Stack gap={4} align="center">
      {amounts.map(({ amount, token }) => (
        <TxAmount
          key={token}
          amount={amount}
          symbol={token}
          decimals={getTokenDecimals(token)}
        />
      ))}
    </Stack>
  );
};
