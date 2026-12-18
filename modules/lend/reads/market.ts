import {
  BaseError,
  ContractFunctionRevertedError,
  getContract,
  isAddressEqual,
  type PublicClient,
  type ContractFunctionReturnType,
} from 'viem';

import { LEND_ABIS } from '../abi';
import { resolveLendDeployment } from '../deployments';
import {
  WAD,
  lendableRoom,
  ratePerSecondToApy,
  safeLltv,
  supplyCapHeadroom,
  supplyRatePerSecond,
} from '../math';
import type { VerifiedMarket } from '../verify-market';

export const getDeployment = (
  client: PublicClient,
  verified: VerifiedMarket,
) => {
  const { chainId, deployment, market } = verified;
  const config = resolveLendDeployment(chainId, deployment);
  if (
    !config?.markets.includes(market) ||
    (client.chain && client.chain.id !== chainId)
  ) {
    throw new Error('Unexpected Lend deployment');
  }
  return config;
};

// Viem also wraps an empty -32603 in ContractFunctionRevertedError.
const isRevert = (error: unknown) =>
  error instanceof BaseError &&
  error.walk(
    (cause) =>
      (cause instanceof ContractFunctionRevertedError &&
        (cause.data !== undefined || (!!cause.raw && cause.raw !== '0x'))) ||
      (typeof cause === 'object' &&
        cause !== null &&
        'code' in cause &&
        cause.code === 3),
  ) !== null;

const readPrice = async (request: Promise<bigint>) => {
  try {
    const price = await request;
    return price > 0n
      ? { price, priceError: undefined }
      : { price: undefined, priceError: 'invalid' as const };
  } catch (error) {
    return {
      price: undefined,
      priceError: isRevert(error)
        ? ('revert' as const)
        : ('unavailable' as const),
    };
  }
};

const getRates = (
  rate: bigint,
  supplied: bigint,
  borrowed: bigint,
  fee: bigint,
) => {
  const borrowApy = ratePerSecondToApy(rate);
  if (borrowApy === undefined) throw new Error('Invalid Lend rate');
  return {
    borrowRatePerSecond: rate,
    borrowApy,
    supplyApy: ratePerSecondToApy(
      supplyRatePerSecond(rate, supplied, borrowed, fee),
    ),
    grossSupplyApy: ratePerSecondToApy(
      supplyRatePerSecond(rate, supplied, borrowed, 0n),
    ),
  };
};

type ActivationConfig = ContractFunctionReturnType<
  typeof LEND_ABIS.lendController,
  'view',
  'collateralActivationConfig'
>;

// Mirror CollateralActivationLib.setConfig, including its seven-day limit.
const validActivation = (config: ActivationConfig) => {
  const { minActivationDelay, maxActivationDelay, maxGuardiansQuorumDelay } =
    config;
  return (
    minActivationDelay > 0 &&
    minActivationDelay <= maxActivationDelay &&
    (maxGuardiansQuorumDelay === 0 ||
      maxGuardiansQuorumDelay > maxActivationDelay) &&
    [
      maxActivationDelay,
      config.activatingLockDuration,
      maxGuardiansQuorumDelay,
      config.delayPerStrike,
      config.delayPerSuspect,
    ].every((delay) => delay <= 7 * 86400) &&
    config.minActivationAmount > 0n &&
    config.maxDelayInflow > 0n &&
    config.minDepositAmount <= config.minActivationAmount
  );
};

export const readLendMarket = async (
  client: PublicClient,
  verified: VerifiedMarket,
  signal?: AbortSignal,
) => {
  signal?.throwIfAborted();
  const { core } = getDeployment(client, verified);
  const { market } = verified;
  const [chainId, block] = await Promise.all([
    client.getChainId(),
    client.getBlock(),
  ]);
  if (chainId !== verified.chainId || block.number < verified.blockNumber) {
    throw new Error('Unexpected Lend network or block');
  }
  signal?.throwIfAborted();
  const at = { blockNumber: block.number };
  const controller = getContract({
    abi: LEND_ABIS.lendController,
    address: market.controller,
    client,
  }).read;
  const [
    state,
    oracle,
    maxDeposit,
    isFrozen,
    isPaused,
    hasBadDebt,
    activation,
    guardian,
  ] = await Promise.all([
    client.readContract({
      address: core,
      abi: LEND_ABIS.lendCore,
      functionName: 'market',
      args: [market.marketId],
      ...at,
    }),
    readPrice(
      client.readContract({
        address: market.oracle,
        abi: LEND_ABIS.lendOracle,
        functionName: 'price',
        ...at,
      }),
    ),
    controller.maxDeposit(at).catch(() => undefined),
    controller.isFrozen(at),
    controller.isPaused(at),
    controller.hasBadDebt(at).catch(() => undefined),
    controller.collateralActivationConfig(at),
    controller.guardianSignals(at),
  ]);
  signal?.throwIfAborted();
  const [
    totalSupplyAssets,
    totalSupplyShares,
    totalBorrowAssets,
    totalBorrowShares,
    lastUpdate,
    fee,
  ] = state;
  if (
    !isAddressEqual(guardian, market.guardianSignals) ||
    !lastUpdate ||
    lastUpdate > block.timestamp ||
    fee > WAD / 4n ||
    totalBorrowAssets > totalSupplyAssets ||
    !validActivation(activation)
  ) {
    throw new Error('Inconsistent Lend market');
  }
  const { loanToken, collateralToken, irm, lltv } = market;
  const rates = await client
    .readContract({
      address: irm,
      abi: LEND_ABIS.lendIrm,
      functionName: 'borrowRateView',
      args: [[loanToken, collateralToken, market.oracle, irm, lltv], state],
      ...at,
    })
    .then((rate) => getRates(rate, totalSupplyAssets, totalBorrowAssets, fee))
    .catch(() => undefined);
  signal?.throwIfAborted();
  return {
    ...verified,
    ...at,
    blockTimestamp: block.timestamp,
    ...oracle,
    totalSupplyAssets,
    totalSupplyShares,
    totalBorrowAssets,
    totalBorrowShares,
    availableLiquidity: totalSupplyAssets - totalBorrowAssets,
    utilizationWad:
      totalSupplyAssets === 0n
        ? 0n
        : (totalBorrowAssets * WAD) / totalSupplyAssets,
    lastUpdate,
    fee,
    rates,
    maxDeposit,
    maxLtv: safeLltv(market),
    depositRoom:
      maxDeposit !== undefined && rates
        ? lendableRoom(
            maxDeposit,
            supplyCapHeadroom(totalBorrowAssets, rates.borrowRatePerSecond),
          )
        : undefined,
    isFrozen,
    isPaused,
    hasBadDebt,
    activation,
  };
};

export type MarketSnapshot = Awaited<ReturnType<typeof readLendMarket>>;
