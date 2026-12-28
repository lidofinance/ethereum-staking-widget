import { useEffect, useMemo, useRef, type PropsWithChildren } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';

import { config } from 'config';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  getCollateralWithdrawLimit,
  publicLendMarketQuery,
  useLendMarket,
  useLendMarketReadArgs,
  useLendWallet,
  walletLendCollateralWalletQueryOptions,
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
  useRevalidateOnChange,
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
import { isStEthCollateralToken } from '../manage-collateral/collateral-tokens';
import { useLendWithdrawCollateral } from '../manage-collateral/withdraw/use-lend-withdraw-collateral';
import { LEND_WITHDRAW_COLLATERAL_EVENTS } from '../manage-collateral/withdraw/withdraw-events';
import { getLendWithdrawCollateralGasLimit } from '../manage-collateral/withdraw/withdraw-gas-limit';
import { checkWithdrawal } from '../manage-collateral/withdraw/withdraw-rules';
import { LEND_REPAY_EVENTS, LEND_REPAY_WITHDRAW_EVENTS } from './repay-events';
import { getRepayAction } from './repay-action';
import {
  followCollateralMax,
  type FollowedCollateralMax,
} from './repay-collateral';
import { getLendRepayGasCost } from './repay-gas-limit';
import { followRepayMax, type FollowedRepayMax } from './repay-max';
import { getChosenWholeDebt, isChosenWholeDebt } from './repay-rules';
import { useLendRepay } from './use-lend-repay';
import { useLendRepayWithdraw } from './use-lend-repay-withdraw';
import { useRepayCollateralTokens } from './use-repay-collateral-tokens';
import { useShownRepay } from './use-shown-repay';
import { lendRepayFormResolver } from './validation';

import type { LendMarketId } from '../routing/pages';
import type {
  LendRepayFormValidatedValues,
  LendRepayFormValues,
  LendRepayValidationContext,
} from './types';

const REVALIDATED = ['amount', 'collateralAmount'] as const;
const REVALIDATED_BY = [
  ...REVALIDATED,
  'token',
  'chosenWholeDebt',
  'collateralToken',
] as const;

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
  const collateralTokens = useRepayCollateralTokens(marketId);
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
          tokens,
          debt: positionData.debtAssets,
          loanTokenBalance: walletData.balances.loanToken,
          etherBalance: walletData.balances.native,
          isSmartAccount: isAA,
          // the tokens of the amounts are known only to the resolver
          getGasCost: (token, hasCollateral) =>
            getLendRepayGasCost(token, maxGasPrice, hasCollateral),
          getWithdrawGasCost: (isStEth) =>
            composeMaxTxCost({
              gasLimit: getLendWithdrawCollateralGasLimit(isStEth),
              maxGasPrice,
              isTxFeesNeeded: false,
            }),
          readCollateral: collateralTokens
            ? async () => {
                const [market, collateralWallet] = await Promise.all([
                  readPublicQuery(
                    queryClient,
                    publicLendMarketQuery(readArgs),
                    'static',
                  ),
                  queryClient.query({
                    ...walletLendCollateralWalletQueryOptions(
                      readArgs,
                      address,
                    ),
                    staleTime: 'static',
                  }),
                ]);
                return {
                  tokens: collateralTokens,
                  getWithdrawLimit: (debt) =>
                    getCollateralWithdrawLimit(market, {
                      collateral: positionData.collateral,
                      buckets: positionData.buckets,
                      debt,
                    }),
                  stEthRate: collateralWallet.stEth?.rate,
                  isFrozen: market.isFrozen,
                };
              }
            : undefined,
        };
      },
    };
  }, [
    isOnMarketChain,
    address,
    readArgs,
    queryClient,
    tokens,
    collateralTokens,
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
      collateralAmount: null,
      collateralToken: collateralTokens?.collateral ?? '',
    },
    mode: 'onChange',
    context: validationContext,
    resolver: useLatestResolver(lendRepayFormResolver),
  });
  const { control, getValues, setValue, trigger, reset, formState } = form;
  const { isSubmitting } = formState;

  const [token, amount, chosenWholeDebt, collateralAmount, collateralToken] =
    useWatch({
      control,
      name: [
        'token',
        'amount',
        'chosenWholeDebt',
        'collateralAmount',
        'collateralToken',
      ],
    });
  const {
    debt,
    payable,
    gasReserve,
    followedMax,
    loanDecimals,
    collateralLimit,
    collateralRange,
    isCollateralStEth,
    stEthRate,
    isRepayOutOfReach,
  } = useShownRepay({
    marketId,
    token,
    amount,
    chosenWholeDebt,
    collateralAmount,
    collateralToken,
  });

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

  // The limit of the collateral goes down as the debt grows. An amount that
  // was the whole limit follows it under the same repay and token.
  const collateralMaxKey = [
    address,
    collateralToken,
    collateralAmount,
    amount,
    chosenWholeDebt,
  ].join(':');
  // a repay that cannot be made says nothing about the limit
  const collateralMax = isRepayOutOfReach ? undefined : collateralRange?.max;
  const followedCollateralRef = useRef<FollowedCollateralMax>({
    key: collateralMaxKey,
    max: collateralMax,
  });
  useEffect(() => {
    if (isSubmitting) return;
    const step = followCollateralMax({
      previous: followedCollateralRef.current,
      key: collateralMaxKey,
      amount: getValues('collateralAmount'),
      max: collateralMax,
    });
    followedCollateralRef.current = step.next;
    if (step.amount !== undefined)
      setValue('collateralAmount', step.amount, { shouldValidate: true });
  }, [collateralMaxKey, collateralMax, isSubmitting, getValues, setValue]);

  // An error of one amount can come from the other: both are checked again.
  useRevalidateOnChange({
    form,
    sources: REVALIDATED_BY,
    targets: REVALIDATED,
  });

  // A stale error would keep the submit blocked after the data changed.
  const checkedData = [
    address,
    isAA,
    token,
    debt,
    wallet?.balances.native,
    wallet?.balances.loanToken,
    maxGasPrice,
    collateralToken,
    collateralLimit?.min,
    collateralLimit?.max,
    stEthRate?.stEthPerWstEth,
    snapshot?.isFrozen,
  ].join(':');
  useRevalidateOnNewData({
    checkedData,
    hasAmount: () =>
      getValues('amount') !== null || getValues('collateralAmount') !== null,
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

  const isTracked = isLendMarketTracked(marketId);
  const repay = useLendRepay({
    readArgs,
    analytics: isTracked ? LEND_REPAY_EVENTS : undefined,
    onRetry: retryFire,
  });
  const repayWithdraw = useLendRepayWithdraw({
    readArgs,
    collateralTokens,
    analytics: isTracked ? LEND_REPAY_WITHDRAW_EVENTS : undefined,
    onRetry: retryFire,
  });
  const withdrawCollateral = useLendWithdrawCollateral({
    readArgs,
    tokens: collateralTokens,
    analytics: isTracked ? LEND_WITHDRAW_COLLATERAL_EVENTS : undefined,
    onRetry: retryFire,
  });

  const controller = useMemo(
    (): FormControllerContextValueType<
      LendRepayFormValues,
      LendRepayFormValidatedValues
    > => ({
      onSubmit: async (values) => {
        const action = getRepayAction(values);
        const repayArgs = {
          token: values.token,
          chosenWholeDebt: isChosenWholeDebt(values.chosenWholeDebt, debt)
            ? values.chosenWholeDebt
            : undefined,
          gasReserve,
        };
        // the checks of the form passed, so the action has its amounts
        if (action === 'repay')
          return (
            !!values.amount && repay({ ...repayArgs, amount: values.amount })
          );
        // the collateral of the amount, by the limit the form shows
        const isShownForToken =
          !!collateralTokens &&
          isCollateralStEth ===
            isStEthCollateralToken(values.collateralToken, collateralTokens);
        const { collateral: shownCollateral } =
          values.collateralAmount && collateralLimit && isShownForToken
            ? checkWithdrawal({
                amount: values.collateralAmount,
                isStEth: isCollateralStEth,
                stEthRate,
                limit: collateralLimit,
              })
            : {};
        if (!values.collateralAmount || shownCollateral === undefined) {
          // the limit moved under the amount: the form reports it
          void trigger('collateralAmount');
          return false;
        }
        const withdrawal = {
          shownCollateral,
          collateralAmount: values.collateralAmount,
          collateralToken: values.collateralToken,
        };
        if (action === 'withdraw' || !values.amount)
          return withdrawCollateral({
            amount: withdrawal.collateralAmount,
            token: withdrawal.collateralToken,
            shownCollateral,
          });
        return repayWithdraw({
          ...repayArgs,
          ...withdrawal,
          amount: values.amount,
        });
      },
      // keep the tokens
      onReset: (values) =>
        reset({
          amount: null,
          token: values.token,
          chosenWholeDebt: null,
          collateralAmount: null,
          collateralToken: values.collateralToken,
        }),
      retryEvent,
    }),
    [
      repay,
      repayWithdraw,
      withdrawCollateral,
      collateralTokens,
      trigger,
      debt,
      gasReserve,
      collateralLimit,
      isCollateralStEth,
      stEthRate,
      reset,
      retryEvent,
    ],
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
