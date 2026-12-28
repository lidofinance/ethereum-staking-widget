import {
  getContract,
  type ContractFunctionReturnType,
  type PublicClient,
} from 'viem';

import {
  LEND_CONTROLLER_ABI,
  LEND_CORE_ABI,
  LEND_IRM_ABI,
  LEND_ORACLE_ABI,
} from '../abi';
import {
  lendableRoom,
  ratePerSecondToApy,
  safeLltv,
  supplyCapHeadroom,
  supplyRatePerSecond,
  WAD,
} from '../math';

import type { LendDeployment, LendMarket } from '../deployments';

export type LendActivationConfig = ContractFunctionReturnType<
  typeof LEND_CONTROLLER_ABI,
  'view',
  'collateralActivationConfig'
>;

type MarketTotals = {
  totalSupplyAssets: bigint;
  totalBorrowAssets: bigint;
  fee: bigint;
};

const getRates = (
  borrowRatePerSecond: bigint,
  { totalSupplyAssets, totalBorrowAssets, fee }: MarketTotals,
) => {
  const supplyApyAt = (feeWad: bigint) =>
    ratePerSecondToApy(
      supplyRatePerSecond(
        borrowRatePerSecond,
        totalSupplyAssets,
        totalBorrowAssets,
        feeWad,
      ),
    );
  const borrowApy = ratePerSecondToApy(borrowRatePerSecond);
  if (borrowApy === undefined) return undefined;
  return {
    borrowRatePerSecond,
    borrowApy,
    supplyApy: supplyApyAt(fee),
    // before the market fee
    grossSupplyApy: supplyApyAt(0n),
  };
};

/**
 * The market state at one block: every read is pinned to it, so the figures
 * agree with each other. A read that fails leaves its figure undefined.
 */
export const readLendMarket = async (
  publicClient: PublicClient,
  deployment: LendDeployment,
  market: LendMarket,
) => {
  const block = await publicClient.getBlock();
  const atBlock = { blockNumber: block.number };
  const controller = getContract({
    abi: LEND_CONTROLLER_ABI,
    address: market.controller,
    client: publicClient,
  }).read;

  const [
    marketState,
    oraclePrice,
    maxDeposit,
    isFrozen,
    isPaused,
    hasBadDebt,
    activation,
  ] = await Promise.all([
    publicClient.readContract({
      address: deployment.core,
      abi: LEND_CORE_ABI,
      functionName: 'market',
      args: [market.marketId],
      ...atBlock,
    }),
    publicClient
      .readContract({
        address: market.oracle,
        abi: LEND_ORACLE_ABI,
        functionName: 'price',
        ...atBlock,
      })
      .catch(() => undefined),
    controller.maxDeposit(atBlock).catch(() => undefined),
    controller.isFrozen(atBlock),
    controller.isPaused(atBlock),
    controller.hasBadDebt(atBlock).catch(() => undefined),
    controller.collateralActivationConfig(atBlock),
  ]);

  const [
    totalSupplyAssets,
    totalSupplyShares,
    totalBorrowAssets,
    totalBorrowShares,
    lastUpdate,
    fee,
  ] = marketState;
  const { loanToken, collateralToken, oracle, irm, lltv } = market;

  const rates = await publicClient
    .readContract({
      address: irm,
      abi: LEND_IRM_ABI,
      functionName: 'borrowRateView',
      args: [
        { loanToken, collateralToken, oracle, irm, lltv },
        {
          totalSupplyAssets,
          totalSupplyShares,
          totalBorrowAssets,
          totalBorrowShares,
          lastUpdate,
          fee,
        },
      ],
      ...atBlock,
    })
    .then((borrowRatePerSecond) =>
      getRates(borrowRatePerSecond, {
        totalSupplyAssets,
        totalBorrowAssets,
        fee,
      }),
    )
    .catch(() => undefined);

  return {
    chainId: deployment.chainId,
    market,
    blockNumber: block.number,
    blockTimestamp: block.timestamp,
    // a reverting oracle and a failed request both leave the market without a price
    price: oraclePrice ? oraclePrice : undefined,
    totalSupplyAssets,
    totalSupplyShares,
    totalBorrowAssets,
    totalBorrowShares,
    availableLiquidity:
      totalSupplyAssets > totalBorrowAssets
        ? totalSupplyAssets - totalBorrowAssets
        : 0n,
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

export type LendMarketSnapshot = Awaited<ReturnType<typeof readLendMarket>>;
