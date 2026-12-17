import invariant from 'tiny-invariant';
import { erc20Abi, type Address } from 'viem';
import { getPublicClient } from 'wagmi/actions';

import { config } from 'config';
import { getTokenAddress } from 'config/networks/token-address';
import { isSupportedL2Chain } from 'consts/chains';
import { STRATEGY_LAZY } from 'modules/query';
import { TOKENS } from 'consts/tokens';
import {
  composeMaxTxCost,
  estimateMaxFee,
  estimateTxFees,
  hasTxSpecificFees,
  isContractCode,
  readEthBalance,
  web3Keys,
  type FeeEstimateTx,
} from 'modules/web3';
import { stakingKeys } from 'features/staking/query-keys';

import type { QueryClient, QueryKey } from '@tanstack/react-query';
import type { Config } from 'wagmi';
import type { TokenOnChain } from 'utils/token-on-chain';

// every read takes its chain, never the wallet's

export const getClient = (wagmiConfig: Config, chainId: number) => {
  const client = getPublicClient(wagmiConfig, { chainId });
  invariant(client, `No public client for chain ${chainId}`);
  return client;
};

/** the L1 whose protocol an L2's tokens come from; an L1 is its own */
export const getL1ChainOf = (chainId: number) =>
  isSupportedL2Chain(chainId) ? config.defaultChain : chainId;

export const getTokenAddressOrThrow = (chainId: number, token: string) => {
  const address = getTokenAddress(
    chainId,
    token as Parameters<typeof getTokenAddress>[1],
  );
  invariant(address, `No ${token} on chain ${chainId}`);
  return address;
};

/** its own cache entry, outliving the route context polling */
export const cachedRead = <T>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  queryFn: () => Promise<T>,
  staleTime = STRATEGY_LAZY.staleTime,
) => queryClient.query({ queryKey, queryFn, staleTime });

export const readAllowance = (
  wagmiConfig: Config,
  { token, chainId }: TokenOnChain,
  owner: Address,
  spender: Address,
) =>
  getClient(wagmiConfig, chainId).readContract({
    address: getTokenAddressOrThrow(chainId, token),
    abi: erc20Abi,
    functionName: 'allowance',
    args: [owner, spender],
  });

/** an ERC-20 balance; ETH is read through `readEthBalance` */
export const readTokenBalance = (
  wagmiConfig: Config,
  { token, chainId }: TokenOnChain,
  account: Address,
) =>
  getClient(wagmiConfig, chainId).readContract({
    address: getTokenAddressOrThrow(chainId, token),
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [account],
  });

type ReadMaxTxCostArgs = {
  queryClient: QueryClient;
  wagmiConfig: Config;
  chainId: number;
  gasLimit: bigint;
  /** for chains that charge an L1 data fee per tx */
  tx?: FeeEstimateTx;
  /** an EIP-5792 wallet prices the batch itself */
  isAA: boolean;
};

/**
 * upper-bound ETH cost: gas limit × max price, plus the L1 data fee where
 * charged
 */
export const readMaxTxCost = async ({
  queryClient,
  wagmiConfig,
  chainId,
  gasLimit,
  tx,
  isAA,
}: ReadMaxTxCostArgs) => {
  const client = getClient(wagmiConfig, chainId);
  const isTxFeesNeeded = !!tx && hasTxSpecificFees(chainId);
  const [{ maxFeePerGas }, txFees] = await Promise.all([
    cachedRead(
      queryClient,
      web3Keys.fees.maxGasPrice({ chainId, isWalletPriced: isAA }),
      () => estimateMaxFee(client, chainId, { isWalletPriced: isAA }),
    ),
    isTxFeesNeeded && tx
      ? cachedRead(queryClient, stakingKeys.tx.fees({ chainId, tx }), () =>
          estimateTxFees(client, chainId, tx),
        )
      : undefined,
  ]);
  const cost = composeMaxTxCost({
    gasLimit,
    maxGasPrice: maxFeePerGas,
    txFees,
    isTxFeesNeeded,
  });
  invariant(cost !== undefined, `No tx cost on chain ${chainId}`);
  return cost;
};

export type SpendBalances = {
  balance: bigint;
  etherBalance: bigint;
};

type ReadSpendBalancesArgs = {
  queryClient: QueryClient;
  wagmiConfig: Config;
  tokenIn: TokenOnChain;
  account: Address;
};

/** ETH from the shared balance entry: the position and other routes read it */
export const readSpendBalances = async ({
  queryClient,
  wagmiConfig,
  tokenIn,
  account,
}: ReadSpendBalancesArgs): Promise<SpendBalances> => {
  const pendingEtherBalance = readEthBalance({
    queryClient,
    wagmiConfig,
    chainId: tokenIn.chainId,
    account,
  });
  const [balance, etherBalance] = await Promise.all([
    tokenIn.token === TOKENS.eth
      ? pendingEtherBalance
      : readTokenBalance(wagmiConfig, tokenIn, account),
    pendingEtherBalance,
  ]);
  return { balance, etherBalance };
};

type ReadIsSmartAccountArgs = {
  queryClient: QueryClient;
  wagmiConfig: Config;
  chainId: number;
  account: Address;
  isAA: boolean;
};

/**
 * AA or contract wallet (gas can be sponsored). Per chain: an account can
 * be a contract on one chain and an EOA on another.
 */
export const readIsSmartAccount = async ({
  queryClient,
  wagmiConfig,
  chainId,
  account,
  isAA,
}: ReadIsSmartAccountArgs) => {
  if (isAA) return true;
  const code = await cachedRead(
    queryClient,
    stakingKeys.tx.accountCode({ chainId, account }),
    async () =>
      (await getClient(wagmiConfig, chainId).getCode({ address: account })) ??
      null,
    Infinity,
  );
  return isContractCode(code ?? undefined);
};
