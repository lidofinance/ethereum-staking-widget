import { skipToken, useQuery } from '@tanstack/react-query';
import { mainnet } from 'viem/chains';

import { STRATEGY_IMMUTABLE, STRATEGY_LAZY } from 'modules/query';

import { canUseStEthCollateral } from '../deployments';
import { lendKeys } from '../query-keys';
import { fetchDefiLlamaStEthRate } from '../reads/defillama-rate';
import {
  readLendBanCounts,
  readLendOracleCreatedAt,
  readLendQuorumFrontier,
  readLendReviewedBlock,
} from '../reads/risks';
import { useLendMarketReadArgs } from './use-lend-market';

/** when the oracle of the market was created, in seconds; undefined for a market without the creation transaction */
export const useLendOracleCreatedAt = (marketSlug: string) => {
  const readArgs = useLendMarketReadArgs(marketSlug);
  const oracleCreationTx = readArgs?.market.oracleCreationTx;

  return useQuery({
    ...STRATEGY_IMMUTABLE,
    queryKey:
      readArgs && oracleCreationTx
        ? lendKeys.oracleCreatedAt({
            chainId: readArgs.deployment.chainId,
            oracleCreationTx,
          })
        : lendKeys.oracleCreatedAt.all,
    queryFn:
      readArgs && oracleCreationTx
        ? () => readLendOracleCreatedAt(readArgs.publicClient, oracleCreationTx)
        : skipToken,
  });
};

/**
 * stETH for one wstETH by DefiLlama, to compare with the oracle. Only for
 * the mainnet market whose collateral is wstETH: `isAvailable` says so.
 */
export const useLendStEthRate = (marketSlug: string) => {
  const readArgs = useLendMarketReadArgs(marketSlug);
  const bundler = readArgs?.deployment.bundler;
  const tokens =
    readArgs &&
    bundler &&
    readArgs.deployment.chainId === mainnet.id &&
    canUseStEthCollateral(readArgs.market, bundler)
      ? { wstEth: bundler.wstEth, stEth: bundler.stEth }
      : undefined;

  const { data, isPending } = useQuery({
    ...STRATEGY_LAZY,
    queryKey: tokens
      ? lendKeys.stEthRate({ chainId: mainnet.id, wstEth: tokens.wstEth })
      : lendKeys.stEthRate.all,
    queryFn: tokens
      ? ({ signal }) => fetchDefiLlamaStEthRate(tokens, signal)
      : skipToken,
  });

  return { data, isPending, isAvailable: !!tokens };
};

/** the block the guardians of the market reviewed up to; null before the first review */
export const useLendReviewedBlock = (marketSlug: string) => {
  const readArgs = useLendMarketReadArgs(marketSlug);
  const guardianArgs = readArgs && {
    chainId: readArgs.deployment.chainId,
    guardianSignals: readArgs.market.guardianSignals,
  };
  // names the guardian: a block of another one is never shown in its place
  const guardianId = guardianArgs
    ? `${guardianArgs.chainId}:${guardianArgs.guardianSignals}`
    : undefined;

  const { data: frontier, isError: isFrontierError } = useQuery({
    ...STRATEGY_LAZY,
    queryKey: guardianArgs
      ? lendKeys.guardianFrontier(guardianArgs)
      : lendKeys.guardianFrontier.all,
    queryFn: readArgs
      ? () => readLendQuorumFrontier(readArgs.publicClient, readArgs.market)
      : skipToken,
  });

  const hasFrontier = readArgs && guardianArgs && frontier !== undefined;
  const reviewedBlock = useQuery({
    ...STRATEGY_IMMUTABLE,
    queryKey: hasFrontier
      ? lendKeys.reviewedBlock({ ...guardianArgs, frontier })
      : lendKeys.reviewedBlock.all,
    queryFn: hasFrontier
      ? () =>
          readLendReviewedBlock(
            readArgs.publicClient,
            readArgs.market,
            frontier,
          )
      : skipToken,
    meta: { guardianId },
    // the block of the frontier before stays while the block of a new one is read
    placeholderData: (previousBlock, previousQuery) =>
      previousQuery?.meta?.guardianId === guardianId
        ? previousBlock
        : undefined,
  });

  return {
    data: reviewedBlock.data,
    isError: isFrontierError || reviewedBlock.isError,
  };
};

/** how many accounts the guardians banned in the market in the last day and week */
export const useLendBanCounts = (marketSlug: string) => {
  const readArgs = useLendMarketReadArgs(marketSlug);

  return useQuery({
    ...STRATEGY_LAZY,
    queryKey: readArgs
      ? lendKeys.banCounts({
          chainId: readArgs.deployment.chainId,
          marketId: readArgs.market.marketId,
        })
      : lendKeys.banCounts.all,
    queryFn: readArgs
      ? () => readLendBanCounts(readArgs.publicClient, readArgs.market)
      : skipToken,
  });
};
