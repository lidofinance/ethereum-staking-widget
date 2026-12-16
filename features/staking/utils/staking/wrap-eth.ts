import { z } from 'zod';

import { config } from 'config';
import { WETH_UNWRAP_GAS_LIMIT } from 'consts/tx';
import { TOKENS } from 'consts/tokens';
import { BALANCE_PADDING, type TxStep } from 'modules/web3';
import {
  amountSchema,
  spendChecks,
  spendMaxAmount,
  validAmount,
} from 'shared/validation';
import { getTokenSymbol } from 'utils/get-token-symbol';
import { readFreshPublicQuery } from 'modules/query';

import {
  readIsSmartAccount,
  readMaxTxCost,
  readSpendBalances,
  type SpendBalances,
} from '../chain-reads';
import {
  stakeLimitChecks,
  stakeLimitStatusQuery,
  type StakeLimitInfo,
} from './stake-limit';

import type { TokenOnChain } from 'utils/token-on-chain';
import type { QueryClient } from '@tanstack/react-query';
import type { Address } from 'viem';
import type { TransactionCallback } from '@lidofinance/lido-ethereum-sdk/core';
import type { Config } from 'wagmi';
import type { TxSubmitTools } from '../form-routes';

// ETH (or WETH, unwrapped first) into wstETH via the referral staker,
// shared by the stake and wrap forms

export type WrapEthContext = SpendBalances & {
  /** the ETH is staked on the way */
  stakeLimit: StakeLimitInfo;
  /** plus the unwrap for WETH */
  gasCost: bigint;
  /** gas can be sponsored: no gas checks, full Max */
  isSmartAccount: boolean;
};

type WrapEthDeps = {
  queryClient: QueryClient;
  wagmiConfig: Config;
  tokenIn: TokenOnChain;
  account: Address;
  isAA: boolean;
};

export const readWrapEthContext = async ({
  queryClient,
  wagmiConfig,
  tokenIn,
  account,
  isAA,
}: WrapEthDeps): Promise<WrapEthContext> => {
  const { chainId } = tokenIn;
  const gasLimit =
    tokenIn.token === TOKENS.weth
      ? config.WRAP_ETH_GASLIMIT_FALLBACK + WETH_UNWRAP_GAS_LIMIT
      : config.WRAP_ETH_GASLIMIT_FALLBACK;
  const [balances, stakeLimit, gasCost, isSmartAccount] = await Promise.all([
    readSpendBalances({ queryClient, wagmiConfig, tokenIn, account }),
    readFreshPublicQuery(
      queryClient,
      stakeLimitStatusQuery({ wagmiConfig, tokenIn }),
    ),
    readMaxTxCost({ queryClient, wagmiConfig, chainId, gasLimit, isAA }),
    readIsSmartAccount({ queryClient, wagmiConfig, chainId, account, isAA }),
  ]);
  return { ...balances, stakeLimit, gasCost, isSmartAccount };
};

type WrapEthPair = { tokenIn: TokenOnChain };

export const wrapEthMaxAmount = (
  context: WrapEthContext,
  { tokenIn }: WrapEthPair,
) =>
  spendMaxAmount({
    ...context,
    tokenIn,
    padding: BALANCE_PADDING,
    limit: context.stakeLimit.currentStakeLimit,
  });

export const wrapEthSchema = (
  context: WrapEthContext,
  { tokenIn }: WrapEthPair,
) => {
  const symbol = getTokenSymbol(tokenIn.token);
  return z.object({
    amount: amountSchema(
      validAmount(symbol),
      ...stakeLimitChecks(context.stakeLimit, { tokenIn }),
      spendChecks({ ...context, tokenIn }),
    ),
  });
};

type WrapEthStepArgs = {
  wrap: TxSubmitTools['lidoSDK']['wrap'];
  amount: bigint;
  referralAddress: Address;
  stepId: string;
};

/** no gas estimate: for WETH the ETH only exists once the unwrap landed */
export const wrapEthStep = async ({
  wrap,
  amount,
  referralAddress,
  stepId,
}: WrapEthStepArgs): Promise<TxStep> => {
  const { to, data } = await wrap.wrapEthPopulateTx({
    value: amount,
    referralAddress,
  });
  return { stepId, to, data, value: amount };
};

type SendWrapEthArgs = Omit<WrapEthStepArgs, 'stepId'> & {
  callback: TransactionCallback;
};

export const sendWrapEth = ({
  wrap,
  amount,
  referralAddress,
  callback,
}: SendWrapEthArgs) =>
  wrap.wrapEth({ value: amount, referralAddress, callback });
