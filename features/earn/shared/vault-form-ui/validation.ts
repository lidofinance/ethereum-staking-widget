import { formatUnits } from 'viem';

import { ValidationError } from 'shared/hook-form/validation/validation-error';
import { formatBalance } from 'utils/formatBalance';

export type VaultAmountErrorReason = 'balance' | 'capacity' | 'min';

// the form reads it to style the error, see useVaultFormError
export type VaultAmountErrorPayload = {
  reason: VaultAmountErrorReason;
  // a longer text with the limit, shown above the button
  details?: string;
};

const throwAmountError = (
  message: string,
  payload: VaultAmountErrorPayload,
) => {
  throw new ValidationError('amount', message, undefined, payload);
};

export const validateVaultBalance = (
  amount: bigint,
  balance: bigint,
  symbol: string,
) => {
  if (amount > balance) {
    throwAmountError(`Insufficient ${symbol} balance`, { reason: 'balance' });
  }
};

export const validateVaultCapacity = (
  amount: bigint,
  capacity: bigint,
  symbol: string,
  action: 'deposit' | 'withdraw' = 'deposit',
  decimals = 18,
) => {
  if (amount <= capacity) return;
  // rounds down, so the shown limit is always safe to enter
  const limit = formatBalance(capacity, {
    decimals,
    adaptiveDecimals: true,
  }).trimmed;
  const details =
    action === 'deposit'
      ? `The vault can accept up to ${limit} ${symbol} right now.`
      : `You can withdraw up to ${limit} ${symbol} right now.`;
  throwAmountError('Exceeds vault capacity', { reason: 'capacity', details });
};

export const validateVaultMin = (
  amount: bigint,
  min: bigint,
  symbol: string,
  decimals = 18,
) => {
  if (amount >= min) return;
  // the exact value: a rounded one can be below the limit
  throwAmountError('Amount too small', {
    reason: 'min',
    details: `Minimum amount is ${formatUnits(min, decimals)} ${symbol}.`,
  });
};
