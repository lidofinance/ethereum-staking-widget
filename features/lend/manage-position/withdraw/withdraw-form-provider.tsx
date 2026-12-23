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

import { isLendMarketTracked } from '../../consts';
import { useLendLoanTokens } from '../use-lend-loan-tokens';
import { getFollowedAmount, type ShownMax } from './followed-amount';
import { useLendWithdraw } from './use-lend-withdraw';
import { useShownWithdrawLimit } from './use-shown-withdraw-limit';
import { lendWithdrawFormResolver } from './validation';
import { LEND_WITHDRAW_EVENTS } from './withdraw-events';
import { getLendWithdrawGasLimit } from './withdraw-gas-limit';
import { isWholeDepositWithdrawal } from './withdraw-limit';

import type { LendMarketId } from '../../routing/pages';
import type {
  LendWithdrawFormValidatedValues,
  LendWithdrawFormValues,
  LendWithdrawValidationContext,
} from './types';

const MARKET_PAUSED = 'Market paused';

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
  // the addresses of the form are of this chain only
  const isOnMarketChain =
    isDappActive && walletChainId === readArgs?.deployment.chainId;

  const {
    limits: shownLimits,
    maxAssets,
    isLimited,
    etherBalance,
  } = useShownWithdrawLimit(marketId);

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
          etherBalance: walletData.balances.native,
          isSmartAccount: isAA,
          // the token of the payout is known only to the resolver
          getGasCost: (token) =>
            composeMaxTxCost({
              gasLimit: getLendWithdrawGasLimit(token),
              maxGasPrice,
              isTxFeesNeeded: false,
            }),
        };
      },
    };
  }, [isOnMarketChain, address, readArgs, queryClient, isAA, maxGasPrice]);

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

  // The deposit grows with interest. An amount set to the maximum follows
  // it, so the whole deposit stays the whole deposit while the form is open.
  const shownMaxRef = useRef<ShownMax>({ maxAssets, isLimited });
  useEffect(() => {
    // a pending transaction keeps its amount; the check runs again after it
    if (isSubmitting) return;
    const shownMax = { maxAssets, isLimited };
    const followedAmount = getFollowedAmount({
      amount: getValues('amount'),
      previous: shownMaxRef.current,
      next: shownMax,
    });
    shownMaxRef.current = shownMax;
    if (followedAmount !== undefined)
      setValue('amount', followedAmount, { shouldValidate: true });
  }, [maxAssets, isLimited, isSubmitting, getValues, setValue]);

  // A stale error would keep the submit blocked after the data changed.
  const token = useWatch({ control, name: 'token' });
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
  ].join(':');
  useEffect(() => {
    // the values of a pending transaction stay as they were sent
    if (getValues('amount') !== null && !isSubmitting) void trigger();
    // only new data starts a check, not the submit state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedData, getValues, trigger]);

  const status = useMemo((): FormStatus => {
    const disabledReason =
      !readArgs || tokens.length === 0
        ? generalErrorTexts.form.unavailable()
        : snapshot?.isPaused
          ? MARKET_PAUSED
          : undefined;
    return { disabledReason, hasWallet: isOnMarketChain };
  }, [readArgs, tokens, snapshot?.isPaused, isOnMarketChain]);

  const withdraw = useLendWithdraw({
    readArgs,
    analytics: isLendMarketTracked(marketId) ? LEND_WITHDRAW_EVENTS : undefined,
    onRetry: retryFire,
  });

  const controller = useMemo(
    (): FormControllerContextValueType<
      LendWithdrawFormValues,
      LendWithdrawFormValidatedValues
    > => ({
      onSubmit: (values) =>
        withdraw({
          ...values,
          isWholeDeposit: isWholeDepositWithdrawal({
            ...shownLimits,
            amount: values.amount,
          }),
          shownShares: shownLimits.supplyShares,
        }),
      // keep the token
      onReset: ({ token: currentToken }) =>
        reset({ amount: null, token: currentToken }),
      retryEvent,
    }),
    [withdraw, shownLimits, reset, retryEvent],
  );

  return (
    <FormProvider {...form}>
      <FormStatusContext.Provider value={status}>
        <FormControllerProvider value={controller}>
          {children}
        </FormControllerProvider>
      </FormStatusContext.Provider>
    </FormProvider>
  );
};
