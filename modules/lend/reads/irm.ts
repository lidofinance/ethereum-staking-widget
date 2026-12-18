import { isAddressEqual, type PublicClient } from 'viem';

import { LEND_ABIS } from '../abi';
import { adaptiveCurve, linearKinkCurve, sampleCurve } from '../math/irm';
import { positiveDifference, WAD } from '../math/units';
import { getDeployment, type MarketSnapshot } from './market';

const readCurve = async (client: PublicClient, snapshot: MarketSnapshot) => {
  const { market, blockNumber, blockTimestamp, lastUpdate, utilizationWad } =
    snapshot;
  const { rateModel, marketId } = market;
  const at = { args: [marketId], blockNumber } as const;
  const implementation = await client.readContract({
    address: market.irm,
    abi: LEND_ABIS.lendIrm,
    functionName: 'marketIrm',
    ...at,
  });
  if (!isAddressEqual(implementation, rateModel.implementation))
    throw new Error('Unexpected IRM implementation');
  if (rateModel.model === 'linearKink') {
    return linearKinkCurve(
      await client.readContract({
        address: rateModel.implementation,
        abi: LEND_ABIS.lendLinearKink,
        functionName: 'marketKinkParams',
        ...at,
      }),
    );
  }

  const adaptive = {
    address: rateModel.implementation,
    abi: LEND_ABIS.lendAdaptive,
    ...at,
  };
  const [config, stored] = await Promise.all([
    client.readContract({ ...adaptive, functionName: 'marketCurveConfig' }),
    client.readContract({ ...adaptive, functionName: 'rateAtTarget' }),
  ]);
  if (!isAddressEqual(config, rateModel.config))
    throw new Error('Unexpected IRM configuration');
  const params = await client.readContract({
    address: rateModel.config,
    abi: LEND_ABIS.lendCurveConfig,
    functionName: 'getCurveParams',
    blockNumber,
  });
  return adaptiveCurve(
    params,
    stored,
    utilizationWad,
    blockTimestamp - lastUpdate,
  );
};

export const readLendIrm = async (
  client: PublicClient,
  snapshot: MarketSnapshot,
) => {
  getDeployment(client, snapshot);
  const {
    market,
    rates,
    fee,
    utilizationWad,
    totalSupplyAssets,
    totalBorrowAssets,
  } = snapshot;
  if (!rates) throw new Error('Unavailable IRM rate');
  const curve = await readCurve(client, snapshot);
  return {
    model: market.rateModel.model,
    implementation: market.rateModel.implementation,
    borrowToTarget: positiveDifference(
      (curve.target * totalSupplyAssets) / WAD,
      totalBorrowAssets,
    ),
    ...sampleCurve(curve, utilizationWad, fee, rates),
  };
};

export type IrmSnapshot = Awaited<ReturnType<typeof readLendIrm>>;
