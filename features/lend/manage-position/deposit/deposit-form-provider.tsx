import { useEffect, useMemo, type PropsWithChildren } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';

import { config } from 'config';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  publicLendMarketQuery,
  useLendMarket,
  useLendMarketReadArgs,
  useLendWallet,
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

import { LEND_DEPOSIT_EVENTS } from './deposit-events';
import { getLendDepositGasLimit } from './deposit-gas-limit';
import { isLendMarketTracked } from '../../consts';
import { useLendLoanTokens } from '../use-lend-loan-tokens';
import { useLendDeposit } from './use-lend-deposit';
import { lendDepositFormResolver } from './validation';

import type { LendMarketId } from '../../routing/pages';
import type {
  LendDepositFormValidatedValues,
  LendDepositFormValues,
  LendDepositValidationContext,
} from './types';

const MARKET_PAUSED = 'Market paused';

type LendDepositFormProviderProps = PropsWithChildren<{
  marketId: LendMarketId;
  /** false where the market takes no new deposits, e.g. by region */
  isAvailable?: boolean;
}>;

export const LendDepositFormProvider = ({
  marketId,
  isAvailable = true,
  children,
}: LendDepositFormProviderProps) => {
  const queryClient = useQueryClient();
  const { address, isDappActive, walletChainId } = useDappStatus();
  const { isAA } = useAA();
  const { maxGasPrice } = useMaxGasPrice(config.defaultChain);
  const { retryEvent, retryFire } = useFormControllerRetry();

  const readArgs = useLendMarketReadArgs(marketId);
  const { data: snapshot } = useLendMarket(marketId);
  const { data: wallet } = useLendWallet(marketId);
  const tokens = useLendLoanTokens(marketId);
  // the addresses of the form are of this chain only
  const isOnMarketChain =
    isDappActive && walletChainId === readArgs?.deployment.chainId;

  // The resolver reads the caches the form shows, so both agree.
  const validationContext = useMemo((): LendDepositValidationContext => {
    if (!isOnMarketChain || !address || !readArgs) return { readData: null };
    return {
      readData: async () => {
        // What the form shows: a keystroke must not start a read. The
        // checks before the send read the chain again.
        const [market, walletData] = await Promise.all([
          readPublicQuery(
            queryClient,
            publicLendMarketQuery(readArgs),
            'static',
          ),
          queryClient.query({
            ...walletLendWalletQueryOptions(readArgs, address),
            staleTime: 'static',
          }),
        ]);
        return {
          chainId: readArgs.deployment.chainId,
          etherBalance: walletData.balances.native,
          loanTokenBalance: walletData.balances.loanToken,
          maxDeposit: market.maxDeposit,
          hasBadDebt: market.hasBadDebt,
          isSmartAccount: isAA,
          // the token of the amount is known only to the resolver
          getGasCost: (token) =>
            composeMaxTxCost({
              gasLimit: getLendDepositGasLimit(token),
              maxGasPrice,
              isTxFeesNeeded: false,
            }),
        };
      },
    };
  }, [isOnMarketChain, address, readArgs, queryClient, isAA, maxGasPrice]);

  const form = useForm<
    LendDepositFormValues,
    LendDepositValidationContext,
    LendDepositFormValidatedValues
  >({
    defaultValues: {
      amount: null,
      token: tokens[0] ?? TOKEN_SYMBOLS.weth,
      isBadDebtAccepted: false,
    },
    mode: 'onChange',
    context: validationContext,
    resolver: useLatestResolver(lendDepositFormResolver),
  });
  const { control, getValues, trigger, reset, setValue, formState } = form;

  // A stale error would keep the submit blocked after the data changed.
  const token = useWatch({ control, name: 'token' });
  const checkedData = [
    address,
    isAA,
    token,
    wallet?.balances.native,
    wallet?.balances.loanToken,
    snapshot?.maxDeposit,
    snapshot?.hasBadDebt,
    maxGasPrice,
  ].join(':');
  const { isSubmitting } = formState;
  useEffect(() => {
    // the values of a pending transaction stay as they were sent
    if (getValues('amount') !== null && !isSubmitting) void trigger();
    // only new data starts a check, not the submit state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedData, getValues, trigger]);

  // the acceptance is for the debt the lender saw, not for a later one
  const hasBadDebt = snapshot?.hasBadDebt;
  useEffect(() => {
    if (hasBadDebt === false) setValue('isBadDebtAccepted', false);
  }, [hasBadDebt, setValue]);

  const status = useMemo((): FormStatus => {
    const disabledReason =
      !isAvailable || !readArgs || tokens.length === 0
        ? generalErrorTexts.form.unavailable()
        : snapshot?.isPaused
          ? MARKET_PAUSED
          : undefined;
    return { disabledReason, hasWallet: isOnMarketChain };
  }, [isAvailable, readArgs, tokens, snapshot?.isPaused, isOnMarketChain]);

  const deposit = useLendDeposit({
    readArgs,
    analytics: isLendMarketTracked(marketId) ? LEND_DEPOSIT_EVENTS : undefined,
    onRetry: retryFire,
  });

  const controller = useMemo(
    (): FormControllerContextValueType<
      LendDepositFormValues,
      LendDepositFormValidatedValues
    > => ({
      onSubmit: deposit,
      // keep the token
      onReset: ({ token: currentToken }) =>
        reset({ amount: null, token: currentToken, isBadDebtAccepted: false }),
      retryEvent,
    }),
    [deposit, reset, retryEvent],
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
