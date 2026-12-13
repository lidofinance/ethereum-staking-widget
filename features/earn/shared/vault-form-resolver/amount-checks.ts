import { formatUnits } from 'viem';

import { atLeast, atMost, type AmountCheck } from 'shared/validation';
import { formatBalance } from 'utils/formatBalance';

const ROUNDING_MIN_AMOUNT = 100n;

/** a vault rejects a smaller amount: share conversion rounds it to zero */
export const vaultRoundingMinimum = (): AmountCheck =>
  atLeast(ROUNDING_MIN_AMOUNT, 'Amount too small');

type VaultLimitArgs = {
  limit: bigint;
  symbol: string;
  decimals?: number;
};

/** the exact value: a rounded one can be below the minimum */
export const vaultMinimum = ({
  limit,
  symbol,
  decimals = 18,
}: VaultLimitArgs): AmountCheck =>
  atLeast(limit, `Minimum amount is ${formatUnits(limit, decimals)} ${symbol}`);

/** rounds down, so the shown limit is always safe to enter */
export const vaultCapacity = ({
  limit,
  symbol,
  decimals = 18,
  action,
}: VaultLimitArgs & { action: 'deposit' | 'withdraw' }): AmountCheck => {
  const shown = formatBalance(limit, {
    decimals,
    adaptiveDecimals: true,
  }).trimmed;
  return atMost(
    limit,
    action === 'deposit'
      ? `The vault can accept up to ${shown} ${symbol} right now`
      : `You can withdraw up to ${shown} ${symbol} right now`,
  );
};
