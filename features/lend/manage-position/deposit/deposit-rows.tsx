import { useWatch } from 'react-hook-form';
import { DataListRow } from '@lidofinance/lido-app-ui';

import { useLendMarket, useLendPosition } from 'modules/lend';
import { useDappStatus } from 'modules/web3';

import { formatRatePercent } from '../../utils/format';
import { DepositBalanceRow } from '../deposit-balance-row';

import type { LendMarketId } from '../../routing/pages';
import type { LendDepositFormValues } from './types';

type LendDepositRowsProps = { marketId: LendMarketId };

/** the rate and the deposit of the lender before and after the amount */
export const LendDepositRows = ({ marketId }: LendDepositRowsProps) => {
  const [amount, token] = useWatch<LendDepositFormValues, ['amount', 'token']>({
    name: ['amount', 'token'],
  });
  const { data: snapshot } = useLendMarket(marketId);
  const { data: position } = useLendPosition(marketId);
  const decimals = snapshot?.market.loanDecimals;

  const { isDappActive } = useDappStatus();
  // No deposit without a wallet. With one, no figure until the position is read.
  const depositNow = isDappActive ? position?.supplyAssets : 0n;
  const depositAfter =
    amount && depositNow !== undefined ? depositNow + amount : undefined;

  return (
    <>
      <DataListRow
        label="Lend APY"
        value={formatRatePercent(snapshot?.rates?.supplyApy)}
        dataTestId={{ root: 'lend-deposit-apy' }}
      />
      <DepositBalanceRow
        token={token}
        depositNow={depositNow}
        depositAfter={depositAfter}
        decimals={decimals}
        testId="lend-deposit-balance"
      />
    </>
  );
};
