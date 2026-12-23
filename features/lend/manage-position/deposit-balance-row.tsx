import { DataListRow } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters';

import { LEND_MARKET_CONTENT } from '../consts';
import { LEND_DATA_UNAVAILABLE } from '../utils/format';

import type { LendMarketId } from '../routing/pages';

type DepositBalanceRowProps = {
  marketId: LendMarketId;
  /** the deposit of the lender now; undefined until it is read */
  depositNow: bigint | undefined;
  /** the deposit after the amount of the form; none without an amount */
  depositAfter: bigint | undefined;
  decimals: number | undefined;
  testId: string;
};

/** the deposit of the lender before and after the amount of a form */
export const DepositBalanceRow = ({
  marketId,
  depositNow,
  depositAfter,
  decimals,
  testId,
}: DepositBalanceRowProps) => (
  <DataListRow
    label={`Deposit (${LEND_MARKET_CONTENT[marketId].loanSymbol})`}
    dataTestId={{ root: testId }}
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
);
