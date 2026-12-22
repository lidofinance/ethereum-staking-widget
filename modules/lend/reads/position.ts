import { getContract, type Address, type PublicClient } from 'viem';

import {
  LEND_CONTROLLER_ABI,
  LEND_CORE_ABI,
  LEND_GUARDIAN_SIGNALS_ABI,
  LEND_VAULT_ABI,
} from '../abi';
import { accruedInterest, debtAssetsUp, isActivatingMatured } from '../math';
import { getPositionLimits } from './position-limits';

import type { LendDeployment } from '../deployments';
import type { LendMarketSnapshot } from './market';

// The debt the core would report at the snapshot block: shares at the totals
// with the interest since the last accrual.
const getProjectedDebt = (
  {
    rates,
    totalBorrowAssets,
    totalBorrowShares,
    blockTimestamp,
    lastUpdate,
  }: LendMarketSnapshot,
  borrowShares: bigint,
) => {
  if (!borrowShares) return 0n;
  if (!rates) return undefined;
  const interest = accruedInterest(
    totalBorrowAssets,
    rates.borrowRatePerSecond,
    blockTimestamp - lastUpdate,
  );
  return debtAssetsUp(
    borrowShares,
    totalBorrowAssets + interest,
    totalBorrowShares,
  );
};

/** the account's position at the block of the market snapshot */
export const readLendPosition = async (
  publicClient: PublicClient,
  deployment: LendDeployment,
  snapshot: LendMarketSnapshot,
  account: Address,
) => {
  const { market, blockNumber, blockTimestamp, activation, isFrozen } =
    snapshot;
  const atBlock = { blockNumber };
  const controller = getContract({
    abi: LEND_CONTROLLER_ABI,
    address: market.controller,
    client: publicClient,
  }).read;
  const vault = getContract({
    abi: LEND_VAULT_ABI,
    address: market.vault,
    client: publicClient,
  }).read;

  const [[, borrowShares, collateral], controllerPosition, supplyShares] =
    await Promise.all([
      publicClient.readContract({
        address: deployment.core,
        abi: LEND_CORE_ABI,
        functionName: 'position',
        args: [market.marketId, account],
        ...atBlock,
      }),
      controller.positionOf([account], atBlock).catch((error: unknown) => {
        // positionOf needs the oracle and the rate model even without debt
        if (snapshot.price !== undefined && snapshot.rates) throw error;
        return undefined;
      }),
      vault.balanceOf([account], atBlock),
    ]);

  const isQuorumNeeded =
    !!controllerPosition?.activating &&
    !isFrozen &&
    !controllerPosition.banned &&
    blockTimestamp >= controllerPosition.unlockTime;
  const [supplyAssets, quorumFrontier] = await Promise.all([
    supplyShares
      ? vault.convertToAssets([supplyShares], atBlock).catch(() => undefined)
      : 0n,
    isQuorumNeeded
      ? publicClient
          .readContract({
            address: market.guardianSignals,
            abi: LEND_GUARDIAN_SIGNALS_ABI,
            functionName: 'getQuorumFrontier',
            ...atBlock,
          })
          .catch(() => undefined)
      : undefined,
  ]);

  // the controller moves a matured lot to active only in a transaction
  const isMatured =
    !!controllerPosition &&
    !controllerPosition.banned &&
    isActivatingMatured(
      {
        timestamp: blockTimestamp,
        isFrozen,
        quorumFrontier: BigInt(quorumFrontier ?? 0),
        maxGuardiansQuorumDelay: BigInt(activation.maxGuardiansQuorumDelay),
      },
      controllerPosition.unlockTime,
    );
  const buckets = controllerPosition && {
    active:
      controllerPosition.active +
      (isMatured ? controllerPosition.activating : 0n),
    activating: isMatured ? 0n : controllerPosition.activating,
    dust: controllerPosition.dust,
    unlockTime: controllerPosition.unlockTime,
  };
  const debtAssets =
    controllerPosition?.debtAssets ?? getProjectedDebt(snapshot, borrowShares);
  const banned = controllerPosition?.banned;

  return {
    account,
    blockNumber,
    supplyShares,
    supplyAssets,
    collateral,
    buckets,
    borrowShares,
    debtAssets,
    banned,
    ...getPositionLimits(snapshot, {
      collateral,
      buckets,
      debt: debtAssets,
      banned,
    }),
  };
};

export type LendPositionSnapshot = Awaited<ReturnType<typeof readLendPosition>>;
