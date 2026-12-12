import { z } from 'zod';

import {
  amountSchema,
  spendChecks,
  spendMaxAmount,
  validAmount,
} from 'shared/validation';
import { getTokenSymbol } from 'utils/get-token-symbol';

import {
  readIsSmartAccount,
  readMaxTxCost,
  readSpendBalances,
  type SpendBalances,
} from '../../../../utils';
import { readBalanceOut } from './reads';
import { routeContextKeyDeps } from './route-helpers';

import type { FeeEstimateTx } from 'modules/web3';
import type { WrapWalletDeps, WrapRoutePair } from '../../types';

/** converting stETH or wstETH (not ETH): balances, gas, the balance out */
export type TokenConvertContext = SpendBalances & {
  /** ETH cost of the flow, the approval included when it may be needed */
  gasCost: bigint;
  /** AA / contract wallet on tokenIn's chain: no gas checks, full Max */
  isSmartAccount: boolean;
  balanceOut: bigint;
};

type TokenConvertGas = {
  gasLimit: bigint;
  /** the flow's main tx, where the chain prices each tx (an L1 data fee) */
  estimateTx?: FeeEstimateTx;
};

export const tokenConvertContextQuery = (
  deps: WrapWalletDeps,
  { gasLimit, estimateTx }: TokenConvertGas,
) => ({
  contextQueryKeyDeps: routeContextKeyDeps(deps),
  queryFn: async (): Promise<TokenConvertContext> => {
    const { queryClient, wagmiConfig, tokenIn, account, isAA } = deps;
    const { chainId } = tokenIn;
    const [balances, gasCost, isSmartAccount, balanceOut] = await Promise.all([
      readSpendBalances(wagmiConfig, tokenIn, account),
      readMaxTxCost({
        queryClient,
        wagmiConfig,
        chainId,
        gasLimit,
        tx: estimateTx,
        isAA,
      }),
      readIsSmartAccount({ queryClient, wagmiConfig, chainId, account, isAA }),
      readBalanceOut(deps),
    ]);
    return { ...balances, gasCost, isSmartAccount, balanceOut };
  },
});

/** a token is converted whole: Max is its balance, gas comes from ETH */
export const tokenConvertMaxAmount = (
  context: TokenConvertContext,
  { tokenIn }: WrapRoutePair,
) => spendMaxAmount({ ...context, tokenIn, padding: 0n });

export const tokenConvertSchema = (
  context: TokenConvertContext,
  { tokenIn }: WrapRoutePair,
) =>
  z.object({
    amount: amountSchema(
      validAmount(getTokenSymbol(tokenIn.token)),
      spendChecks({ ...context, tokenIn }),
    ),
  });
