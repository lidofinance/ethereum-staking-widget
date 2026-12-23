import { useEffect, useMemo, type PropsWithChildren } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';

import { config } from 'config';
import {
  publicLendMarketQuery,
  useLendCollateralWallet,
  useLendMarket,
  useLendMarketReadArgs,
  useLendPosition,
  walletLendCollateralWalletQueryOptions,
  walletLendPositionQueryOptions,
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
import { useLendCollateralTokens } from '../use-lend-collateral-tokens';
import { LEND_SUPPLY_COLLATERAL_EVENTS } from './supply-events';
import { getLendSupplyCollateralGasLimit } from './supply-gas-limit';
import { useLendSupplyCollateral } from './use-lend-supply-collateral';
import { lendSupplyCollateralFormResolver } from './validation';

import type { LendMarketId } from '../../routing/pages';
import type {
  LendSupplyCollateralFormValidatedValues,
  LendSupplyCollateralFormValues,
  LendSupplyCollateralValidationContext,
} from './types';

const MARKET_PAUSED = 'Market paused';

type LendSupplyCollateralFormProviderProps = PropsWithChildren<{
  marketId: LendMarketId;
}>;

export const LendSupplyCollateralFormProvider = ({
  marketId,
  children,
}: LendSupplyCollateralFormProviderProps) => {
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
    useMemo((): LendSupplyCollateralValidationContext => {
      if (!isOnMarketChain || !address || !readArgs || !tokens)
        return { readData: null };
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
              ...walletLendCollateralWalletQueryOptions(readArgs, address),
              staleTime: 'static',
            }),
          ]);
          return {
            tokens,
            collateralBalance: walletData.balances.collateralToken,
            stEth: walletData.stEth,
            etherBalance: walletData.balances.native,
            buckets: positionData.buckets,
            minDeposit: market.activation.minDepositAmount,
            minActivation: market.activation.minActivationAmount,
            hasInstantActivation: walletData.hasInstantActivation,
            collateralDecimals: readArgs.market.collateralDecimals,
            isSmartAccount: isAA,
            // the token of the amount is known only to the resolver
            getGasCost: (isStEth) =>
              composeMaxTxCost({
                gasLimit: getLendSupplyCollateralGasLimit(isStEth),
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
    LendSupplyCollateralFormValues,
    LendSupplyCollateralValidationContext,
    LendSupplyCollateralFormValidatedValues
  >({
    defaultValues: { amount: null, token: tokens?.collateral ?? '' },
    mode: 'onChange',
    context: validationContext,
    resolver: useLatestResolver(lendSupplyCollateralFormResolver),
  });
  const { control, getValues, trigger, reset, formState } = form;
  const { isSubmitting } = formState;

  // A stale error would keep the submit blocked after the data changed.
  const token = useWatch({ control, name: 'token' });
  const checkedData = [
    address,
    isAA,
    token,
    wallet?.balances.collateralToken,
    wallet?.balances.native,
    wallet?.stEth?.balance,
    wallet?.stEth?.rate.wstEthPerStEth,
    wallet?.hasInstantActivation,
    position?.buckets?.active,
    position?.buckets?.activating,
    position?.buckets?.dust,
    snapshot?.activation.minDepositAmount,
    snapshot?.activation.minActivationAmount,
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
      !readArgs || !tokens
        ? generalErrorTexts.form.unavailable()
        : snapshot?.isPaused
          ? MARKET_PAUSED
          : undefined;
    return { disabledReason, hasWallet: isOnMarketChain };
  }, [readArgs, tokens, snapshot?.isPaused, isOnMarketChain]);

  const supplyCollateral = useLendSupplyCollateral({
    readArgs,
    tokens,
    analytics: isLendMarketTracked(marketId)
      ? LEND_SUPPLY_COLLATERAL_EVENTS
      : undefined,
    onRetry: retryFire,
  });

  const controller = useMemo(
    (): FormControllerContextValueType<
      LendSupplyCollateralFormValues,
      LendSupplyCollateralFormValidatedValues
    > => ({
      onSubmit: supplyCollateral,
      // keep the token
      onReset: ({ token: currentToken }) =>
        reset({ amount: null, token: currentToken }),
      retryEvent,
    }),
    [supplyCollateral, reset, retryEvent],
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
