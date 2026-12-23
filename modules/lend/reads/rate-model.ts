import { isAddressEqual, type PublicClient } from 'viem';

import {
  LEND_ADAPTIVE_CURVE_CONFIG_ABI,
  LEND_ADAPTIVE_CURVE_IRM_ABI,
  LEND_IRM_ROUTER_ABI,
  LEND_LINEAR_KINK_IRM_ABI,
} from '../abi';
import {
  getAdaptiveCurve,
  getLinearKinkCurve,
  sampleRateCurve,
} from '../math/irm';
import { WAD } from '../math';

import type { LendMarketSnapshot } from './market';

const readRateCurve = async (
  publicClient: PublicClient,
  {
    market,
    blockNumber,
    blockTimestamp,
    lastUpdate,
    utilizationWad,
  }: LendMarketSnapshot,
) => {
  const { rateModel, marketId } = market;
  const atMarket = { args: [marketId], blockNumber } as const;

  // the router can be pointed at another model: the registry must follow it
  const implementation = await publicClient.readContract({
    address: market.irm,
    abi: LEND_IRM_ROUTER_ABI,
    functionName: 'marketIrm',
    ...atMarket,
  });
  if (!isAddressEqual(implementation, rateModel.implementation))
    throw new Error('Unexpected rate model implementation');

  if (rateModel.model === 'linearKink') {
    const [optimalUtilization, baseRate, slope1, slope2] =
      await publicClient.readContract({
        address: rateModel.implementation,
        abi: LEND_LINEAR_KINK_IRM_ABI,
        functionName: 'marketKinkParams',
        ...atMarket,
      });
    return getLinearKinkCurve({
      optimalUtilization,
      baseRate,
      slope1,
      slope2,
    });
  }

  const [curveConfig, storedRateAtTarget] = await Promise.all([
    publicClient.readContract({
      address: rateModel.implementation,
      abi: LEND_ADAPTIVE_CURVE_IRM_ABI,
      functionName: 'marketCurveConfig',
      ...atMarket,
    }),
    publicClient.readContract({
      address: rateModel.implementation,
      abi: LEND_ADAPTIVE_CURVE_IRM_ABI,
      functionName: 'rateAtTarget',
      ...atMarket,
    }),
  ]);
  if (!isAddressEqual(curveConfig, rateModel.config))
    throw new Error('Unexpected rate model configuration');

  const curveParams = await publicClient.readContract({
    address: rateModel.config,
    abi: LEND_ADAPTIVE_CURVE_CONFIG_ABI,
    functionName: 'getCurveParams',
    blockNumber,
  });
  return getAdaptiveCurve(
    curveParams,
    storedRateAtTarget,
    utilizationWad,
    blockTimestamp - lastUpdate,
  );
};

/** the rate curve of the market at the block of its snapshot */
export const readLendRateModel = async (
  publicClient: PublicClient,
  snapshot: LendMarketSnapshot,
) => {
  const {
    market,
    rates,
    fee,
    utilizationWad,
    totalSupplyAssets,
    totalBorrowAssets,
    blockNumber,
  } = snapshot;
  if (!rates) throw new Error('The market has no rates');

  const curve = await readRateCurve(publicClient, snapshot);
  const targetBorrowAssets =
    (curve.targetUtilization * totalSupplyAssets) / WAD;

  return {
    blockNumber,
    model: market.rateModel.model,
    implementation: market.rateModel.implementation,
    utilizationWad,
    borrowToTarget:
      targetBorrowAssets > totalBorrowAssets
        ? targetBorrowAssets - totalBorrowAssets
        : 0n,
    ...sampleRateCurve(curve, utilizationWad, fee, rates),
  };
};

export type LendRateModelSnapshot = Awaited<
  ReturnType<typeof readLendRateModel>
>;
