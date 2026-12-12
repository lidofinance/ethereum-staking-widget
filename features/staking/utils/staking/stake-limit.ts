import { parseEther } from 'viem';
import { StethAbi } from '@lidofinance/lido-ethereum-sdk/stake';

import { config } from 'config';
import { QA_KEYS } from 'consts/qa-keys';
import { TOKENS } from 'consts/tokens';
import { LIMIT_LEVEL } from 'types';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { getClient, getTokenAddressOrThrow } from '../chain-reads';
import { errorTexts } from '../error-texts';

import type { TokenOnChain } from 'utils/token-on-chain';
import type { PublicQuery } from 'modules/web3';
import type { Config } from 'wagmi';
import type { AmountCheck } from 'shared/validation';

export type StakeLimitInfo = {
  isStakingPaused: boolean;
  isStakingLimitSet: boolean;
  /** 0 while paused or exhausted */
  currentStakeLimit: bigint;
  maxStakeLimit: bigint;
  level: LIMIT_LEVEL;
};

// below a quarter of the max: almost exhausted
const WARN_THRESHOLD_RATIO = 4n;

export const getLimitLevel = (maxLimit: bigint, currentLimit: bigint) => {
  if (currentLimit === 0n) return LIMIT_LEVEL.REACHED;
  if (maxLimit / currentLimit >= WARN_THRESHOLD_RATIO) return LIMIT_LEVEL.WARN;
  return LIMIT_LEVEL.SAFE;
};

// QA helpers: the QA_KEYS.stakeLimitFullInfo localStorage entry overrides the read, e.g.
// {"currentStakeLimit":"0","maxStakeLimit":"150000"}
const readStakeLimitMock = (): StakeLimitInfo | null => {
  if (!config.enableQaHelpers || typeof window === 'undefined') return null;
  const mock = window.localStorage.getItem(QA_KEYS.stakeLimitFullInfo);
  if (!mock) return null;
  try {
    const parsed = JSON.parse(mock);
    const currentStakeLimit = parseEther(String(parsed.currentStakeLimit));
    const maxStakeLimit = parseEther(String(parsed.maxStakeLimit));
    return {
      isStakingPaused: !!parsed.isStakingPaused,
      isStakingLimitSet: parsed.isStakingLimitSet ?? true,
      currentStakeLimit,
      maxStakeLimit,
      level: getLimitLevel(maxStakeLimit, currentStakeLimit),
    };
  } catch (error) {
    console.warn('[staking] stake limit mock is not valid JSON', error);
    return null;
  }
};

const readStakeLimitInfo = async (
  wagmiConfig: Config,
  chainId: number,
): Promise<StakeLimitInfo> => {
  const mock = readStakeLimitMock();
  if (mock) return mock;

  const [isStakingPaused, isStakingLimitSet, currentStakeLimit, maxStakeLimit] =
    await getClient(wagmiConfig, chainId).readContract({
      address: getTokenAddressOrThrow(chainId, TOKENS.steth),
      abi: StethAbi,
      functionName: 'getStakeLimitFullInfo',
    });
  return {
    isStakingPaused,
    isStakingLimitSet,
    currentStakeLimit,
    maxStakeLimit,
    level: getLimitLevel(maxStakeLimit, currentStakeLimit),
  };
};

export const withinStakeLimit =
  (
    {
      level,
      currentStakeLimit,
    }: Pick<StakeLimitInfo, 'level' | 'currentStakeLimit'>,
    symbol: string,
  ): AmountCheck =>
  (schema) =>
    schema
      .refine(
        () => level !== LIMIT_LEVEL.REACHED,
        errorTexts.stake.form.stakeLimitReached(),
      )
      .max(
        currentStakeLimit,
        errorTexts.stake.form.stakeLimitExceeded(currentStakeLimit, symbol),
      );

type StakeLimitPublicDeps = { wagmiConfig: Config; tokenIn: TokenOnChain };

/** a staking route's public status */
export const stakeLimitStatusQuery = ({
  wagmiConfig,
  tokenIn,
}: StakeLimitPublicDeps): PublicQuery<StakeLimitInfo> => ({
  queryKey: ['stake-limit', tokenIn.chainId],
  queryFn: () => readStakeLimitInfo(wagmiConfig, tokenIn.chainId),
});

type StakeLimitPair = { tokenIn: TokenOnChain };

/** a staking route's status checks */
export const stakeLimitChecks = (
  stakeLimit: StakeLimitInfo,
  { tokenIn }: StakeLimitPair,
) => [withinStakeLimit(stakeLimit, getTokenSymbol(tokenIn.token))];
