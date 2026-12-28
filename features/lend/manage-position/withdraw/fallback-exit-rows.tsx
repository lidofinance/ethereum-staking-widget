import { DataListRow } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters';

import { LEND_DATA_UNAVAILABLE } from '../../utils/format';

import type { LendFallbackExit } from 'modules/lend';

type FallbackExitRowsProps = {
  /** undefined until the vault answers for the amount */
  exit: LendFallbackExit | undefined;
  loanSymbol: string;
  loanDecimals: number;
  collateralSymbol: string;
  collateralDecimals: number;
};

/** the two tokens a withdrawal over the liquidity is received in */
export const FallbackExitRows = ({
  exit,
  loanSymbol,
  loanDecimals,
  collateralSymbol,
  collateralDecimals,
}: FallbackExitRowsProps) => (
  <>
    <DataListRow
      label="You will receive"
      info={`The split you'll receive across ${loanSymbol} and ${collateralSymbol}.`}
      value=""
    />
    <DataListRow
      label={loanSymbol}
      dataTestId={{ root: 'lend-fallback-exit-loan' }}
      value={
        <FormatToken
          fallback={LEND_DATA_UNAVAILABLE}
          amount={exit?.loanAssets}
          decimals={loanDecimals}
        />
      }
    />
    <DataListRow
      label={collateralSymbol}
      dataTestId={{ root: 'lend-fallback-exit-collateral' }}
      value={
        <FormatToken
          fallback={LEND_DATA_UNAVAILABLE}
          amount={exit?.collateralSeized}
          decimals={collateralDecimals}
        />
      }
    />
  </>
);
