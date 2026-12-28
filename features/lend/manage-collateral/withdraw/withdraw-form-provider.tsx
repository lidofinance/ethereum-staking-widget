import { useEffect, useMemo, useRef, type PropsWithChildren } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';

import { config } from 'config';
import {
  useLendCollateralWallet,
  useLendMarket,
  useLendMarketReadArgs,
  useLendPosition,
  walletLendCollateralWalletQueryOptions,
  walletLendPositionQueryOptions,
} from 'modules/lend';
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
  LEND_MARKET_PAUSED,
  LEND_MARKET_FROZEN,
  isLendMarketTracked,
} from '../../consts';
import { useRevalidateOnNewData } from '../../hooks/use-revalidate-on-new-data';
import { getComparedMax, getFollowedMaxDown } from '../../utils/followed-max';
import { useLendCollateralTokens } from '../use-lend-collateral-tokens';
import { useLendWithdrawCollateral } from './use-lend-withdraw-collateral';
import { useShownWithdrawRange } from './use-shown-withdraw-range';
import { lendWithdrawCollateralFormResolver } from './validation';
import { LEND_WITHDRAW_COLLATERAL_EVENTS } from './withdraw-events';
import { getLendWithdrawCollateralGasLimit } from './withdraw-gas-limit';
import { checkWithdrawal } from './withdraw-rules';

import type { LendMarketId } from '../../routing/pages';
import type {
  LendWithdrawCollateralFormValidatedValues,
  LendWithdrawCollateralFormValues,
  LendWithdrawCollateralValidationContext,
} from './types';

type LendWithdrawCollateralFormProviderProps = PropsWithChildren<{
  marketId: LendMarketId;
}>;

export const LendWithdrawCollateralFormProvider = ({
  marketId,
  children,
}: LendWithdrawCollateralFormProviderProps) => {
  const queryClient = useQueryClient();
  const { address, isDappActive, walletChainId } = useDappStatus();
  const { isAA } = useAA();
  const { maxGasPrice } = useMaxGasPrice(config.defaultChain);
  const { retryEvent, retryFire } = useFormControllerRetry();

  const readArgs = useLendMarketReadArgs(marketId);
  const { data: snapshot } = useLendMarket(marketId);
  const { data: position } = useLendPosition(marketId);
  const { data: wallet } = useLendCollateralWallet(marketId);
  const tokens = useLendCollateralTokens(marketId);
  // the addresses of the form are of this chain only
  const isOnMarketChain =
    isDappActive && walletChainId === readArgs?.deployment.chainId;

  // The resolver reads the caches the form shows, so both agree.
  const validationContext =
    useMemo((): LendWithdrawCollateralValidationContext => {
      if (!isOnMarketChain || !address || !readArgs || !tokens)
        return { readData: null };
      return {
        readData: async () => {
          // What the form shows: a keystroke must not start a read. The
          // limit is read again when the transaction starts.
          const [positionData, walletData] = await Promise.all([
            queryClient.query({
              ...walletLendPositionQueryOptions(readArgs, address),
              staleTime: 'static',
            }),
            queryClient.query({
              ...walletLendCollateralWalletQueryOptions(readArgs, address),
              staleTime: 'static',
            }),
          ]);
          return {
            tokens,
            limit: positionData.withdrawLimit,
            stEthRate: walletData.stEth?.rate,
            etherBalance: walletData.balances.native,
            isSmartAccount: isAA,
            // the token of the amount is known only to the resolver
            getGasCost: (isStEth) =>
              composeMaxTxCost({
                gasLimit: getLendWithdrawCollateralGasLimit(isStEth),
                maxGasPrice,
                isTxFeesNeeded: false,
              }),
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
    LendWithdrawCollateralFormValues,
    LendWithdrawCollateralValidationContext,
    LendWithdrawCollateralFormValidatedValues
  >({
    defaultValues: { amount: null, token: tokens?.collateral ?? '' },
    mode: 'onChange',
    context: validationContext,
    resolver: useLatestResolver(lendWithdrawCollateralFormResolver),
  });
  const { control, getValues, setValue, trigger, reset, formState } = form;
  const { isSubmitting } = formState;

  const token = useWatch({ control, name: 'token' });
  const { isStEth, limit, stEthRate, range } = useShownWithdrawRange(
    marketId,
    token,
  );
  const shownMax = range?.max;

  // The limit goes down as the debt grows. An amount that was the whole
  // limit follows it, so it does not become an amount over the limit.
  const followedRef = useRef({ token, max: shownMax });
  useEffect(() => {
    // a pending transaction keeps its amount; the check runs again after it
    if (isSubmitting) return;
    const previous = followedRef.current;
    // a maximum in another token is not comparable
    if (previous.token !== token) {
      followedRef.current = { token, max: shownMax };
      return;
    }
    const compared = {
      amount: getValues('amount'),
      previousMax: previous.max,
      nextMax: shownMax,
    };
    const followedAmount = getFollowedMaxDown(compared);
    followedRef.current = { token, max: getComparedMax(compared) };
    if (followedAmount !== undefined)
      setValue('amount', followedAmount || null, { shouldValidate: true });
  }, [token, shownMax, isSubmitting, getValues, setValue]);

  // A stale error would keep the submit blocked after the data changed.
  const checkedData = [
    address,
    isAA,
    token,
    position?.withdrawLimit?.min,
    position?.withdrawLimit?.max,
    wallet?.balances.native,
    wallet?.stEth?.rate.stEthPerWstEth,
    maxGasPrice,
  ].join(':');
  useRevalidateOnNewData({
    checkedData,
    hasAmount: () => getValues('amount') !== null,
    isSubmitting,
    trigger,
  });

  const hasDebt = (position?.debtAssets ?? 0n) > 0n;
  const status = useMemo((): FormStatus => {
    const disabledReason =
      !readArgs || !tokens
        ? generalErrorTexts.form.unavailable()
        : snapshot?.isPaused
          ? LEND_MARKET_PAUSED
          : // a freeze holds the collateral only while there is debt
            snapshot?.isFrozen && hasDebt
            ? LEND_MARKET_FROZEN
            : undefined;
    return { disabledReason, hasWallet: isOnMarketChain };
  }, [
    readArgs,
    tokens,
    snapshot?.isPaused,
    snapshot?.isFrozen,
    hasDebt,
    isOnMarketChain,
  ]);

  const withdrawCollateral = useLendWithdrawCollateral({
    readArgs,
    tokens,
    analytics: isLendMarketTracked(marketId)
      ? LEND_WITHDRAW_COLLATERAL_EVENTS
      : undefined,
    onRetry: retryFire,
  });

  const controller = useMemo(
    (): FormControllerContextValueType<
      LendWithdrawCollateralFormValues,
      LendWithdrawCollateralFormValidatedValues
    > => ({
      onSubmit: async (values) => {
        // the collateral of the amount, by the limit the form shows
        const { collateral } = limit
          ? checkWithdrawal({ ...values, isStEth, stEthRate, limit })
          : {};
        // the checks of the form passed, so the amount has its collateral
        if (collateral === undefined) return false;
        return withdrawCollateral({ ...values, shownCollateral: collateral });
      },
      // keep the token
      onReset: ({ token: currentToken }) =>
        reset({ amount: null, token: currentToken }),
      retryEvent,
    }),
    [withdrawCollateral, isStEth, limit, stEthRate, reset, retryEvent],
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
