import { composeMaxTxCost, useMaxGasPrice } from 'modules/web3';
import { getMaxAmount } from 'shared/validation';

type UseTokenMaxAmountArgs = {
  balance?: bigint; // user balance
  limit?: bigint; // upper limit
  gasLimit?: bigint; // operation gas limit, priced with the fee-history gas price
  gasCost?: bigint; // operation max cost in wei, takes precedence over gasLimit
  padding?: bigint; // untouchable amount to leave to user
  isPadded?: boolean;
  isLoading?: boolean;
};

// max amount for the Max button; undefined until the data it needs is in
export const useTokenMaxAmount = ({
  limit,
  balance,
  padding,
  gasLimit,
  gasCost,
  isLoading = false,
  isPadded = false,
}: UseTokenMaxAmountArgs): bigint | undefined => {
  const { maxGasPrice } = useMaxGasPrice();

  if (!balance || isLoading) return undefined;

  const cost =
    gasCost ??
    composeMaxTxCost({ gasLimit, maxGasPrice, isTxFeesNeeded: false });
  if (isPadded && cost === undefined) return undefined;

  return getMaxAmount({ balance, limit, isPadded, gasCost: cost, padding });
};
