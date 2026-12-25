import { useEffect, useMemo, useRef, type PropsWithChildren } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';

import { config } from 'config';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  publicLendMarketQuery,
  useLendMarket,
  useLendMarketReadArgs,
  walletLendPositionQueryOptions,
  walletLendWalletQueryOptions,
} from 'modules/lend';
import { readPublicQuery } from 'modules/query';
import {
  composeMaxTxCost,
  useAA,
  useDappStatus,
  useMaxGasPrice,
} from 'modules/web3';
import { generalErrorTexts } from 'shared/error-texts';
import {
  FormStatusContext,
  useLatestResolver,
  type FormStatus,
} from 'shared/hook-form';
import {
  FormControllerProvider,
  useFormControllerRetry,
  type FormControllerContextValueType,
} from 'shared/hook-form/form-controller';

import {
  LEND_MARKET_CONTENT,
  LEND_MARKET_PAUSED,
  isLendMarketTracked,
} from '../../consts';
import { useRevalidateOnNewData } from '../../hooks/use-revalidate-on-new-data';
import { CHECK_UNAVAILABLE } from '../../utils/direct-call-check';
import { useLendLoanTokens } from '../use-lend-loan-tokens';
import { getFollowedAmount, type ShownMax } from './followed-amount';
import {
  FallbackExitPreviewProvider,
  useFallbackExitPreview,
} from './use-fallback-exit-preview';
import { useLendFallbackExit } from './use-lend-fallback-exit';
import { useLendWithdraw } from './use-lend-withdraw';
import { useShownWithdrawLimit } from './use-shown-withdraw-limit';
import { lendWithdrawFormResolver } from './validation';
import {
  LEND_FALLBACK_WITHDRAW_EVENTS,
  LEND_WITHDRAW_EVENTS,
} from './withdraw-events';
import { getLendWithdrawGasLimit } from './withdraw-gas-limit';
import {
  getLendWithdrawRoute,
  isWholeDepositWithdrawal,
} from './withdraw-limit';

import type { LendMarketId } from '../../routing/pages';
import type {
  LendWithdrawFormData,
  LendWithdrawFormValidatedValues,
  LendWithdrawFormValues,
  LendWithdrawValidationContext,
} from './types';

type LendWithdrawFormProviderProps = PropsWithChildren<{
  marketId: LendMarketId;
}>;

export const LendWithdrawFormProvider = ({
  marketId,
  children,
}: LendWithdrawFormProviderProps) => {
  const queryClient = useQueryClient();
  const { address, isDappActive, walletChainId } = useDappStatus();
  const { isAA } = useAA();
  const { maxGasPrice } = useMaxGasPrice(config.defaultChain);
  const { retryEvent, retryFire } = useFormControllerRetry();

  const readArgs = useLendMarketReadArgs(marketId);
  const { data: snapshot } = useLendMarket(marketId);
  const tokens = useLendLoanTokens(marketId);
  const hasFallbackExit = !!readArgs?.deployment.bundler;
  // the addresses of the form are of this chain only
  const isOnMarketChain =
    isDappActive && walletChainId === readArgs?.deployment.chainId;

  const {
    limits: shownLimits,
    maxAssets,
    isCapped,
    etherBalance,
  } = useShownWithdrawLimit(marketId);

  // set below, from what is known of the exit of the amount on screen
  const blockedExitRef = useRef<LendWithdrawFormData['blockedExit']>();

  // The resolver reads the caches the form shows, so both agree.
  const validationContext = useMemo((): LendWithdrawValidationContext => {
    if (!isOnMarketChain || !address || !readArgs) return { readData: null };
    return {
      readData: async () => {
        // What the form shows: a keystroke must not start a read. The
        // checks before the send read the chain again.
        const [market, positionData, walletData] = await Promise.all([
          readPublicQuery(
            queryClient,
            publicLendMarketQuery(readArgs),
            'static',
          ),
          queryClient.query({
            ...walletLendPositionQueryOptions(readArgs, address),
            staleTime: 'static',
          }),
          queryClient.query({
            ...walletLendWalletQueryOptions(readArgs, address),
            staleTime: 'static',
          }),
        ]);
        return {
          supplyAssets: positionData.supplyAssets,
          supplyShares: positionData.supplyShares,
          maxWithdraw: walletData.maxWithdraw,
          maxRedeem: walletData.maxRedeem,
          hasBadDebt: market.hasBadDebt ?? false,
          hasFallbackExit,
          etherBalance: walletData.balances.native,
          isSmartAccount: isAA,
          // the token and the route of the amount are known only to the resolver
          getGasCost: (token, isFallbackExit) =>
            composeMaxTxCost({
              gasLimit: getLendWithdrawGasLimit(token, isFallbackExit),
              maxGasPrice,
              isTxFeesNeeded: false,
            }),
          blockedExit: blockedExitRef.current,
        };
      },
    };
  }, [
    isOnMarketChain,
    address,
    readArgs,
    queryClient,
    hasFallbackExit,
    isAA,
    maxGasPrice,
  ]);

  const form = useForm<
    LendWithdrawFormValues,
    LendWithdrawValidationContext,
    LendWithdrawFormValidatedValues
  >({
    defaultValues: { amount: null, token: tokens[0] ?? TOKEN_SYMBOLS.weth },
    mode: 'onChange',
    context: validationContext,
    resolver: useLatestResolver(lendWithdrawFormResolver),
  });
  const { control, getValues, trigger, reset, setValue, formState } = form;
  const { isSubmitting } = formState;

  const [amount, token] = useWatch({ control, name: ['amount', 'token'] });
  const exitPreview = useFallbackExitPreview({ marketId, amount });
  const { state: exitState, request: exitRequest } = exitPreview;
  // the reason the exit of this amount cannot be sent, for the resolver
  const exitBlockMessage =
    exitState.status === 'refused'
      ? exitState.message
      : exitState.status === 'unavailable'
        ? CHECK_UNAVAILABLE
        : undefined;
  blockedExitRef.current =
    exitBlockMessage && amount
      ? { amount, message: exitBlockMessage }
      : undefined;
  const isExitPending = exitState.status === 'pending';
  const shownExit = exitState.status === 'ready' ? exitState.exit : undefined;

  // The deposit grows with interest. An amount set to the maximum follows
  // it, so the whole deposit stays the whole deposit while the form is open.
  const shownMaxRef = useRef<ShownMax>({ maxAssets, isCapped });
  useEffect(() => {
    // a pending transaction keeps its amount; the check runs again after it
    if (isSubmitting) return;
    const shownMax = { maxAssets, isCapped };
    const followedAmount = getFollowedAmount({
      amount: getValues('amount'),
      previous: shownMaxRef.current,
      next: shownMax,
    });
    shownMaxRef.current = shownMax;
    if (followedAmount !== undefined)
      setValue('amount', followedAmount, { shouldValidate: true });
  }, [maxAssets, isCapped, isSubmitting, getValues, setValue]);

  // A stale error would keep the submit blocked after the data changed.
  const checkedData = [
    address,
    isAA,
    token,
    shownLimits.supplyAssets,
    shownLimits.maxWithdraw,
    shownLimits.maxRedeem,
    shownLimits.supplyShares,
    shownLimits.hasBadDebt,
    etherBalance,
    maxGasPrice,
    exitBlockMessage,
  ].join(':');
  useRevalidateOnNewData({
    checkedData,
    hasAmount: () => getValues('amount') !== null,
    isSubmitting,
    trigger,
  });

  const status = useMemo((): FormStatus => {
    const disabledReason =
      !readArgs || tokens.length === 0
        ? generalErrorTexts.form.unavailable()
        : snapshot?.isPaused
          ? LEND_MARKET_PAUSED
          : undefined;
    return {
      disabledReason,
      // the route or the exit of the amount is not known yet
      isChecking: isExitPending,
      hasWallet: isOnMarketChain,
    };
  }, [readArgs, tokens, snapshot?.isPaused, isExitPending, isOnMarketChain]);

  const isTracked = isLendMarketTracked(marketId);
  const withdraw = useLendWithdraw({
    readArgs,
    analytics: isTracked ? LEND_WITHDRAW_EVENTS : undefined,
    onRetry: retryFire,
  });
  const fallbackExit = useLendFallbackExit({
    readArgs,
    collateralSymbol: LEND_MARKET_CONTENT[marketId].collateralSymbol,
    analytics: isTracked ? LEND_FALLBACK_WITHDRAW_EVENTS : undefined,
    onRetry: retryFire,
  });

  const controller = useMemo(
    (): FormControllerContextValueType<
      LendWithdrawFormValues,
      LendWithdrawFormValidatedValues
    > => ({
      onSubmit: async (values) => {
        const route = getLendWithdrawRoute({
          ...shownLimits,
          amount: values.amount,
        });
        // Limits that are not read do not hold the amount: it goes as one
        // the vault covers, and the dry run before the send checks it.
        if (route !== 'fallback')
          return withdraw({
            ...values,
            isWholeDeposit: isWholeDepositWithdrawal({
              ...shownLimits,
              amount: values.amount,
            }),
            shownShares: shownLimits.supplyShares,
          });
        // over the liquidity only with the exit the form showed for the amount
        if (!exitRequest || !shownExit || values.amount !== amount)
          return false;
        return fallbackExit({ ...values, request: exitRequest, shownExit });
      },
      // keep the token
      onReset: ({ token: currentToken }) =>
        reset({ amount: null, token: currentToken }),
      retryEvent,
    }),
    [
      withdraw,
      fallbackExit,
      exitRequest,
      shownExit,
      amount,
      shownLimits,
      reset,
      retryEvent,
    ],
  );

  return (
    <FormProvider {...form}>
      <FormStatusContext.Provider value={status}>
        <FormControllerProvider value={controller}>
          <FallbackExitPreviewProvider value={exitPreview}>
            {children}
          </FallbackExitPreviewProvider>
        </FormControllerProvider>
      </FormStatusContext.Provider>
    </FormProvider>
  );
};
