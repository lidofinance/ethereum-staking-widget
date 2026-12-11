import { encodeFunctionData, getContract } from 'viem';

import { wethABI } from 'abi/weth-abi';
import { TOKENS } from 'consts/tokens';
import { isStepSettled, type TxFlowResult, type TxStep } from 'modules/web3';

import { getTokenAddressOrThrow } from '../chain-reads';

import type { TransactionCallback } from '@lidofinance/lido-ethereum-sdk/core';
import type { TxSubmitTools } from '../form-routes';
import type { TokenOnChain } from 'utils/token-on-chain';

type LidoCore = TxSubmitTools['lidoSDK']['core'];

// the SDK has no WETH module: WETH9 is addressed directly

/** the same in every flow, so the partial result guard finds it */
export const WETH_UNWRAP_STEP = 'unwrap-weth';

export const unwrapWethStep = (chainId: number, amount: bigint): TxStep => ({
  stepId: WETH_UNWRAP_STEP,
  to: getTokenAddressOrThrow(chainId, TOKENS.weth),
  data: encodeFunctionData({
    abi: wethABI,
    functionName: 'withdraw',
    args: [amount],
  }),
});

export const sendUnwrapWeth = (
  core: LidoCore,
  amount: bigint,
  callback: TransactionCallback,
) => {
  const contract = getContract({
    address: getTokenAddressOrThrow(core.chainId, TOKENS.weth),
    abi: wethABI,
    client: { public: core.publicClient, wallet: core.useWalletClient() },
  });
  return core.performTransaction({
    callback,
    getGasLimit: (options) => contract.estimateGas.withdraw([amount], options),
    sendTransaction: (options) => contract.write.withdraw([amount], options),
  });
};

/**
 * once the unwrap landed the funds are ETH: a failed flow switches the form to
 * it
 */
export const wethFlowPartialResultGuard = (
  { isSuccess, ctx }: Pick<TxFlowResult<unknown>, 'isSuccess' | 'ctx'>,
  chainId: number,
): {
  isSuccess: boolean;
  nextValues?: { tokenIn: TokenOnChain };
} => ({
  isSuccess,
  nextValues:
    !isSuccess && isStepSettled(ctx, WETH_UNWRAP_STEP)
      ? { tokenIn: { chainId, token: TOKENS.eth } }
      : undefined,
});
