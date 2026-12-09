import { TOKENS } from 'consts/tokens';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { ethWithGas, tokenWithEthGas, type AmountCheck } from './amount';
import { getMaxAmount } from './max-amount';

import type { TokenOnChain } from 'utils/token-on-chain';

type SpendArgs = {
  tokenIn: TokenOnChain;
  balance: bigint;
  etherBalance: bigint;
  /** the whole flow's, e.g. unwrap + stake */
  gasCost: bigint;
  /** gas can be sponsored: no gas reserve */
  isSmartAccount: boolean;
};

/** gas is always paid in ETH */
export const spendChecks = ({
  tokenIn,
  balance,
  etherBalance,
  gasCost,
  isSmartAccount,
}: SpendArgs): AmountCheck =>
  tokenIn.token === TOKENS.eth
    ? ethWithGas({ etherBalance, gasCost, isSmartAccount })
    : tokenWithEthGas({
        symbol: getTokenSymbol(tokenIn.token),
        balance,
        etherBalance,
        gasCost,
        isSmartAccount,
      });

type SpendMaxAmountArgs = Omit<SpendArgs, 'etherBalance'> & {
  padding: bigint;
  limit?: bigint;
};

/**
 * ETH keeps gas and `padding` (unless sponsored); other tokens are spent whole
 */
export const spendMaxAmount = ({
  tokenIn,
  balance,
  gasCost,
  isSmartAccount,
  padding,
  limit,
}: SpendMaxAmountArgs) =>
  getMaxAmount({
    balance,
    limit,
    isPadded: tokenIn.token === TOKENS.eth && !isSmartAccount,
    gasCost,
    padding,
  });
