import { useEffect, useMemo, useRef, type PropsWithChildren } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';

import { config } from 'config';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  useLendMarket,
  useLendMarketReadArgs,
  useLendWallet,
  walletLendPositionQueryOptions,
  walletLendWalletQueryOptions,
} from 'modules/lend';
import { useAA, useDappStatus, useMaxGasPrice } from 'modules/web3';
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

import { useLendBorrowTokens } from '../borrow/use-lend-borrow-tokens';
import { LEND_MARKET_PAUSED, isLendMarketTracked } from '../consts';
import { useRevalidateOnNewData } from '../hooks/use-revalidate-on-new-data';
import { LEND_REPAY_EVENTS } from './repay-events';
import { getLendRepayGasCost } from './repay-gas-limit';
import { followRepayMax, type FollowedRepayMax } from './repay-max';
import { getChosenWholeDebt, isChosenWholeDebt } from './repay-rules';
import { useLendRepay } from './use-lend-repay';
import { useShownRepay } from './use-shown-repay';
import { lendRepayFormResolver } from './validation';

import type { LendMarketId } from '../routing/pages';
import type {
  LendRepayFormValidatedValues,
  LendRepayFormValues,
  LendRepayValidationContext,
} from './types';

type LendRepayFormProviderProps = PropsWithChildren<{
  marketId: LendMarketId;
}>;

export const LendRepayFormProvider = ({
  marketId,
  children,
}: LendRepayFormProviderProps) => {
  const queryClient = useQueryClient();
  const { address, isDappActive, walletChainId } = useDappStatus();
  const { isAA } = useAA();
  const { maxGasPrice } = useMaxGasPrice(config.defaultChain);
  const { retryEvent, retryFire } = useFormControllerRetry();

  const readArgs = useLendMarketReadArgs(marketId);
  const { data: snapshot } = useLendMarket(marketId);
  const { data: wallet } = useLendWallet(marketId);
  const tokens = useLendBorrowTokens(marketId);
  // the addresses of the form are of this chain only
  const isOnMarketChain =
    isDappActive && walletChainId === readArgs?.deployment.chainId;

  // The resolver reads the caches the form shows, so both agree.
  const validationContext = useMemo((): LendRepayValidationContext => {
    if (!isOnMarketChain || !address || !readArgs) return { readData: null };
    return {
      readData: async () => {
        // What the form shows: a keystroke must not start a read. The debt
        // is read again when the transaction starts.
        const [positionData, walletData] = await Promise.all([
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
          chainId: readArgs.deployment.chainId,
          tokens,
          debt: positionData.debtAssets,
          loanTokenBalance: walletData.balances.loanToken,
          etherBalance: walletData.balances.native,
          isSmartAccount: isAA,
          // the token of the amount is known only to the resolver
          getGasCost: (token) => getLendRepayGasCost(token, maxGasPrice),
        };
      },
    };
  }, [
    isOnMarketChain,
    address,
    readArgs,
    queryClient,
    tokens,
    isAA,
    maxGasPrice,
  ]);

  const form = useForm<
    LendRepayFormValues,
    LendRepayValidationContext,
    LendRepayFormValidatedValues
  >({
    defaultValues: {
      amount: null,
      token: tokens[0] ?? TOKEN_SYMBOLS.weth,
      chosenWholeDebt: null,
    },
    mode: 'onChange',
    context: validationContext,
    resolver: useLatestResolver(lendRepayFormResolver),
  });
  const { control, getValues, setValue, trigger, reset, formState } = form;
  const { isSubmitting } = formState;

  const [token, amount] = useWatch({ control, name: ['token', 'amount'] });
  const { debt, payable, gasReserve, followedMax, loanDecimals } =
    useShownRepay({ marketId, token, amount: null, chosenWholeDebt: null });

  // The debt grows with every block. An amount that was the whole debt
  // follows it, so it stays the whole debt.
  const followedRef = useRef<FollowedRepayMax>({ token, max: followedMax });
  useEffect(() => {
    // a pending transaction keeps its amount; the check runs again after it
    if (isSubmitting) return;
    const step = followRepayMax({
      previous: followedRef.current,
      token,
      amount: getValues('amount'),
      followedMax,
    });
    followedRef.current = step.next;
    if (step.amount !== undefined)
      setValue('amount', step.amount, { shouldValidate: true });
  }, [token, followedMax, isSubmitting, getValues, setValue]);

  // An amount that is the whole debt, exact or as the page writes it, is a
  // choice to repay it whole. The choice is made when the amount is set and
  // holds while the debt grows by its interest under the same amount.
  const debtRef = useRef({ debt, payable, loanDecimals });
  debtRef.current = { debt, payable, loanDecimals };
  useEffect(() => {
    setValue(
      'chosenWholeDebt',
      getChosenWholeDebt({ amount, ...debtRef.current }) ?? null,
    );
  }, [amount, setValue]);

  // A stale error would keep the submit blocked after the data changed.
  const checkedData = [
    address,
    isAA,
    token,
    debt,
    wallet?.balances.native,
    wallet?.balances.loanToken,
    maxGasPrice,
  ].join(':');
  useRevalidateOnNewData({
    checkedData,
    hasAmount: () => getValues('amount') !== null,
    isSubmitting,
    trigger,
  });

  const status = useMemo(
    (): FormStatus => ({
      disabledReason:
        !readArgs || tokens.length === 0
          ? generalErrorTexts.form.unavailable()
          : snapshot?.isPaused
            ? LEND_MARKET_PAUSED
            : undefined,
      hasWallet: isOnMarketChain,
    }),
    [readArgs, tokens, snapshot?.isPaused, isOnMarketChain],
  );

  const repay = useLendRepay({
    readArgs,
    analytics: isLendMarketTracked(marketId) ? LEND_REPAY_EVENTS : undefined,
    onRetry: retryFire,
  });

  const controller = useMemo(
    (): FormControllerContextValueType<
      LendRepayFormValues,
      LendRepayFormValidatedValues
    > => ({
      onSubmit: ({ chosenWholeDebt, ...values }) =>
        repay({
          ...values,
          chosenWholeDebt: isChosenWholeDebt(chosenWholeDebt, debt)
            ? chosenWholeDebt
            : undefined,
          gasReserve,
        }),
      // keep the token
      onReset: ({ token: currentToken }) =>
        reset({ amount: null, token: currentToken, chosenWholeDebt: null }),
      retryEvent,
    }),
    [repay, debt, gasReserve, reset, retryEvent],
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
