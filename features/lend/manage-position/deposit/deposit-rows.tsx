import { useWatch } from 'react-hook-form';
import { DataListRow } from '@lidofinance/lido-app-ui';

import { useLendMarket, useLendPosition } from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { FormatToken } from 'shared/formatters';

import { LEND_MARKET_CONTENT } from '../../consts';
import { LEND_DATA_UNAVAILABLE, formatRatePercent } from '../../utils/format';

import type { LendMarketId } from '../../routing/pages';
import type { LendDepositFormValues } from './types';

type LendDepositRowsProps = { marketId: LendMarketId };

/** the rate and the deposit of the lender before and after the amount */
export const LendDepositRows = ({ marketId }: LendDepositRowsProps) => {
  const amount = useWatch<LendDepositFormValues, 'amount'>({ name: 'amount' });
  const { data: snapshot } = useLendMarket(marketId);
  const { data: position } = useLendPosition(marketId);
  const { loanSymbol } = LEND_MARKET_CONTENT[marketId];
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
      <DataListRow
        label={`Deposit (${loanSymbol})`}
        dataTestId={{ root: 'lend-deposit-balance' }}
        value={
          <>
            <FormatToken
              fallback={LEND_DATA_UNAVAILABLE}
              amount={depositNow}
              decimals={decimals}
            />
            {depositAfter !== undefined && (
              <>
                {' → '}
                <FormatToken
                  fallback={LEND_DATA_UNAVAILABLE}
                  amount={depositAfter}
                  decimals={decimals}
                />
              </>
            )}
          </>
        }
      />
    </>
  );
};
