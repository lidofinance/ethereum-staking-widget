import { formatUnits } from 'viem';

import { generalErrorTexts } from 'shared/error-texts';
import { atLeast, atMost, type AmountCheck } from 'shared/validation';
import { formatBalance } from 'utils/formatBalance';

/** a vault rejects dust: share conversion rounds it to zero */
export const VAULT_MIN_AMOUNT = 100n;

export const vaultDust = (): AmountCheck =>
  atLeast(VAULT_MIN_AMOUNT, 'Amount too small');

export const vaultBalance = (balance: bigint, symbol: string): AmountCheck =>
  atMost(balance, generalErrorTexts.form.insufficientBalance(balance, symbol));

const BALANCE_MESSAGE = new RegExp(
  `^${generalErrorTexts.form.insufficientBalance(0n, '.+')}$`,
);

/** the vaultBalance error: the input shows the balance in red */
export const isVaultBalanceMessage = (message: string) =>
  BALANCE_MESSAGE.test(message);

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
