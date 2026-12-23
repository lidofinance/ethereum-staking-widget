import { formatUnits } from 'viem';

import { roundAmountUp } from '../../utils/round-amount';
import {
  getAmountForCollateral,
  getSuppliedCollateral,
  getSupplyDepositBlock,
  type SupplyBuckets,
} from './supply-amounts';

import type { StEthRate } from 'modules/lend';

export const STETH_DATA_UNAVAILABLE = 'stETH data unavailable';
export const MATURATION_THRESHOLD_NOT_REACHED =
  'Maturation threshold not reached';
export const getMinimumDepositText = (amount: string, token: string) =>
  `Minimum deposit ${amount} ${token}`;

// the digits a limit is shown with
const LIMIT_DIGITS = 4;

export type SupplyRulesArgs = {
  amount: bigint;
  /** the symbol of the form token, for the texts */
  token: string;
  isStEth: boolean;
  stEthRate: StEthRate | undefined;
  buckets: SupplyBuckets;
  minDeposit: bigint;
  minActivation: bigint;
  hasInstantActivation: boolean;
  collateralDecimals: number;
};

/**
 * Why the market refuses the supply, as the text for the user; none when
 * it takes it. The form and the check before the send use the same rules.
 */
export const findSupplyRefusal = ({
  amount,
  token,
  isStEth,
  stEthRate,
  buckets,
  minDeposit,
  minActivation,
  hasInstantActivation,
  collateralDecimals,
}: SupplyRulesArgs): string | undefined => {
  const suppliedCollateral = getSuppliedCollateral({
    isStEth,
    amount,
    stEthRate,
  });
  if (suppliedCollateral === undefined) return STETH_DATA_UNAVAILABLE;

  const depositBlock = getSupplyDepositBlock({
    suppliedCollateral,
    isStEth,
    buckets,
    minDeposit,
    minActivation,
    hasInstantActivation,
  });
  if (depositBlock === 'belowMinActivation')
    return MATURATION_THRESHOLD_NOT_REACHED;
  if (depositBlock !== 'belowMinDeposit') return undefined;

  // the minimum in the form token, rounded up so the shown amount passes
  const minimum =
    getAmountForCollateral({ isStEth, collateral: minDeposit, stEthRate }) ??
    minDeposit;
  return getMinimumDepositText(
    formatUnits(
      roundAmountUp(minimum, collateralDecimals, LIMIT_DIGITS),
      collateralDecimals,
    ),
    token,
  );
};
