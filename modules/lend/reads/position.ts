import {
  getContract,
  isAddress,
  zeroAddress,
  type Address,
  type PublicClient,
} from 'viem';

import { LEND_ABIS } from '../abi';
import { accruedInterest, debtAssetsUp, isActivatingMatured } from '../math';
import { readBalances } from './balances';
import { getDeployment, type MarketSnapshot } from './market';
import { positionLimits } from './position-limits';

const projectedDebt = (snapshot: MarketSnapshot, shares: bigint) => {
  if (!shares) return 0n;
  const {
    rates,
    totalBorrowAssets,
    totalBorrowShares,
    blockTimestamp,
    lastUpdate,
  } = snapshot;
  if (!rates) return;
  const interest = accruedInterest(
    totalBorrowAssets,
    rates.borrowRatePerSecond,
    blockTimestamp - lastUpdate,
  );
  return debtAssetsUp(shares, totalBorrowAssets + interest, totalBorrowShares);
};

export const readLendPosition = async (
  client: PublicClient,
  snapshot: MarketSnapshot,
  account: Address,
  signal?: AbortSignal,
) => {
  signal?.throwIfAborted();
  const deployment = getDeployment(client, snapshot);
  if (!isAddress(account) || account === zeroAddress)
    throw new Error('Invalid Lend account');
  const { market, blockNumber, blockTimestamp, activation, isFrozen } =
    snapshot;
  const at = { blockNumber };
  const controller = getContract({
    abi: LEND_ABIS.lendController,
    address: market.controller,
    client,
  }).read;
  const vault = getContract({
    abi: LEND_ABIS.lendVault,
    address: market.vault,
    client,
  }).read;
  const guardian = getContract({
    abi: LEND_ABIS.lendGuardian,
    address: market.guardianSignals,
    client,
  }).read;
  const [
    chainId,
    [, borrowShares, collateral],
    dashboard,
    supplyShares,
    hasInstantActivation,
    balances,
  ] = await Promise.all([
    client.getChainId(),
    client.readContract({
      address: deployment.core,
      abi: LEND_ABIS.lendCore,
      functionName: 'position',
      args: [market.marketId, account],
      ...at,
    }),
    controller.positionOf([account], at).catch((error: unknown) => {
      // positionOf needs both feeds even when the account has no debt.
      if (snapshot.price !== undefined && snapshot.rates) throw error;
      return undefined;
    }),
    vault.balanceOf([account], at),
    controller.hasInstantActivation([account], at).catch(() => undefined),
    readBalances(client, snapshot, deployment, account),
  ]);
  signal?.throwIfAborted();
  const debt = projectedDebt(snapshot, borrowShares);
  if (
    chainId !== snapshot.chainId ||
    borrowShares > snapshot.totalBorrowShares ||
    (dashboard &&
      (dashboard.active + dashboard.activating + dashboard.dust !==
        collateral ||
        (borrowShares > 0n && dashboard.debtAssets === 0n) ||
        (debt !== undefined && dashboard.debtAssets !== debt)))
  ) {
    throw new Error('Inconsistent Lend position');
  }
  const [supplyAssets, quorum, banned] = await Promise.all([
    supplyShares
      ? vault.convertToAssets([supplyShares], at).catch(() => undefined)
      : 0n,
    dashboard?.activating &&
    !isFrozen &&
    !dashboard.banned &&
    blockTimestamp >= dashboard.unlockTime
      ? guardian.getQuorumFrontier(at).catch(() => undefined)
      : undefined,
    dashboard
      ? dashboard.banned
      : guardian
          .isBanned([market.marketId, account], at)
          .catch(() => undefined),
  ]);
  signal?.throwIfAborted();
  const matured =
    dashboard &&
    !banned &&
    isActivatingMatured(
      {
        timestamp: blockTimestamp,
        isFrozen,
        quorumFrontier: BigInt(quorum ?? 0),
        maxGuardiansQuorumDelay: BigInt(activation.maxGuardiansQuorumDelay),
      },
      dashboard.unlockTime,
    );
  const buckets = dashboard && {
    active: dashboard.active + (matured ? dashboard.activating : 0n),
    activating: matured ? 0n : dashboard.activating,
    dust: dashboard.dust,
    unlockTime: dashboard.unlockTime,
  };
  const debtAssets = dashboard?.debtAssets ?? debt;
  return {
    account,
    blockNumber,
    marketId: market.marketId,
    supplyShares,
    supplyAssets,
    collateral,
    buckets,
    borrowShares,
    debtAssets,
    banned,
    hasInstantActivation,
    ...balances,
    ...positionLimits(snapshot, {
      collateral,
      buckets,
      debt: debtAssets,
      banned,
    }),
  };
};
