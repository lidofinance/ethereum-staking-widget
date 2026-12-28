import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';

import {
  useLendMarketReadArgs,
  walletLendFallbackExitQueryOptions,
} from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { useDebouncedValue } from 'shared/hooks/useDebouncedValue';

import {
  getDepositAfterFallbackExit,
  getFallbackExitPreviewState,
  getFallbackExitRequest,
  type FallbackExitPreviewState,
} from './fallback-exit';
import { useShownWithdrawLimit } from './use-shown-withdraw-limit';
import { getLendWithdrawRoute } from './withdraw-limit';

import type { LendFallbackExitRequest } from 'modules/lend';
import type { LendMarketId } from '../../routing/pages';

// typing does not ask the vault for every digit
const EXIT_DEBOUNCE_MS = 400;
const EXIT_READ_RETRIES = 2;
// the liquidity and the borrowers change, and a failed read is tried again
const EXIT_RECHECK_MS = 12_000;
// the deposit does not grow by more than a 1/1000 of itself between polls
const INTEREST_BETWEEN_POLLS_PART = 1000n;

type UseFallbackExitPreviewArgs = {
  marketId: LendMarketId;
  amount: bigint | null;
};

type FallbackExitPreview = {
  state: FallbackExitPreviewState;
  /** the amount goes over the liquidity of the vault, by its limits */
  isOverLiquidity: boolean;
  /** what the vault is asked for the amount; none within the liquidity */
  request: LendFallbackExitRequest | undefined;
  /** what the vault releases in the loan token now */
  liquidAssets: bigint | undefined;
  /** the deposit the exit leaves; undefined until the exit is known */
  depositAfter: bigint | undefined;
  /** asked for and not withdrawn; undefined when there is none to show */
  unfilled: bigint | undefined;
};

/**
 * What a withdrawal over the liquidity of the market gives, as the vault
 * answers for the amount of the form. The split between the loan token and
 * the collateral cannot be computed in the app, so the exit is run on the
 * node. Nothing is read for an amount within the liquidity.
 */
export const useFallbackExitPreview = ({
  marketId,
  amount,
}: UseFallbackExitPreviewArgs): FallbackExitPreview => {
  const readArgs = useLendMarketReadArgs(marketId);
  const { address, isDappActive } = useDappStatus();
  const { limits, isLoading: areLimitsLoading } =
    useShownWithdrawLimit(marketId);
  const { supplyAssets, supplyShares } = limits;

  // The deposit grows by its interest between polls, and the form moves an
  // amount that was the whole of it. Until it does, the same amount is
  // still the whole: the deposit is over it by the interest only.
  const wholeDepositAmountRef = useRef<bigint | null>(null);
  const isWholeDeposit =
    !!amount &&
    supplyAssets !== undefined &&
    (amount === supplyAssets ||
      (amount === wholeDepositAmountRef.current &&
        supplyAssets > amount &&
        supplyAssets - amount <= amount / INTEREST_BETWEEN_POLLS_PART));
  useEffect(() => {
    wholeDepositAmountRef.current = isWholeDeposit ? amount : null;
  }, [isWholeDeposit, amount]);

  const route = amount
    ? getLendWithdrawRoute({
        ...limits,
        amount: isWholeDeposit && supplyAssets ? supplyAssets : amount,
      })
    : 'vault';
  // the vault is not asked about an amount the form refuses by itself
  const isWithinDeposit =
    isWholeDeposit ||
    (supplyAssets !== undefined && !!amount && amount <= supplyAssets);
  const settledAmount = useDebouncedValue(amount, EXIT_DEBOUNCE_MS);
  // the whole deposit is one request whatever its amount: nothing to wait for
  const isSettled = isWholeDeposit || settledAmount === amount;

  const request = useMemo(
    () =>
      route === 'fallback' && isSettled && amount && isWithinDeposit
        ? getFallbackExitRequest({ amount, isWholeDeposit })
        : undefined,
    [route, isSettled, amount, isWithinDeposit, isWholeDeposit],
  );
  const query = useQuery({
    ...walletLendFallbackExitQueryOptions(readArgs, address, request),
    enabled: isDappActive && !!request,
    retry: EXIT_READ_RETRIES,
    refetchInterval: EXIT_RECHECK_MS,
  });

  const state = getFallbackExitPreviewState({
    hasWallet: isDappActive,
    amount,
    supplyAssets,
    route,
    areLimitsLoading,
    isRequested: !!request,
    // a failed poll does not hide an answer: the send reads it again
    answer: request ? query.data : undefined,
    // stays set through the next tries, so the state does not go back to pending
    hasReadFailed: query.errorUpdatedAt > 0 && !query.data,
  });
  const deposit =
    state.status === 'ready' &&
    supplyAssets !== undefined &&
    supplyShares !== undefined &&
    readArgs
      ? getDepositAfterFallbackExit({
          exit: state.exit,
          supplyAssets,
          supplyShares,
          loanDecimals: readArgs.market.loanDecimals,
        })
      : undefined;

  return {
    state,
    isOverLiquidity: route === 'fallback',
    request,
    liquidAssets: limits.maxWithdraw,
    depositAfter: deposit?.depositAfter,
    unfilled: deposit?.unfilled,
  };
};

const FallbackExitPreviewContext = createContext<FallbackExitPreview>({
  state: { status: 'none' },
  isOverLiquidity: false,
  request: undefined,
  liquidAssets: undefined,
  depositAfter: undefined,
  unfilled: undefined,
});
FallbackExitPreviewContext.displayName = 'FallbackExitPreview';

/** the provider of the form reads the exit once; its parts show that read */
export const FallbackExitPreviewProvider = FallbackExitPreviewContext.Provider;

export const useShownFallbackExit = () =>
  useContext(FallbackExitPreviewContext);

/**
 * True while the form offers the exit in two tokens for its amount: the
 * vault is asked, or it answered with figures. Not when it refused.
 */
export const useIsFallbackExitOffered = () => {
  const { state, isOverLiquidity } = useShownFallbackExit();
  return (
    isOverLiquidity && (state.status === 'pending' || state.status === 'ready')
  );
};
