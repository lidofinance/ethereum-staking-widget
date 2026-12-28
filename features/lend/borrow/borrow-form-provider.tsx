import { useEffect, useMemo, useRef, type PropsWithChildren } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';

import { config } from 'config';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  publicLendMarketQuery,
  useLendMarket,
  useLendMarketReadArgs,
  useLendPosition,
  useLendWallet,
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

import { isLendMarketTracked } from '../consts';
import { useRevalidateOnNewData } from '../hooks/use-revalidate-on-new-data';
import { getComparedMax, getFollowedMaxDown } from '../utils/followed-max';
import { LEND_BORROW_EVENTS } from './borrow-events';
import { getLendBorrowGasLimit } from './borrow-gas-limit';
import { getBorrowBlockReason, getBorrowLimit } from './borrow-rules';
import { useLendBorrow } from './use-lend-borrow';
import { useLendBorrowTokens } from './use-lend-borrow-tokens';
import { useShownBorrow } from './use-shown-borrow';
import { lendBorrowFormResolver } from './validation';

import type { LendMarketId } from '../routing/pages';
import type {
  LendBorrowFormValidatedValues,
  LendBorrowFormValues,
  LendBorrowValidationContext,
} from './types';

type LendBorrowFormProviderProps = PropsWithChildren<{
  marketId: LendMarketId;
}>;

export const LendBorrowFormProvider = ({
  marketId,
  children,
}: LendBorrowFormProviderProps) => {
  const queryClient = useQueryClient();
  const { address, isDappActive, walletChainId } = useDappStatus();
  const { isAA } = useAA();
  const { maxGasPrice } = useMaxGasPrice(config.defaultChain);
  const { retryEvent, retryFire } = useFormControllerRetry();

  const readArgs = useLendMarketReadArgs(marketId);
  const { data: snapshot } = useLendMarket(marketId);
  const { data: position } = useLendPosition(marketId);
  const { data: wallet } = useLendWallet(marketId);
  const tokens = useLendBorrowTokens(marketId);
  // the addresses of the form are of this chain only
  const isOnMarketChain =
    isDappActive && walletChainId === readArgs?.deployment.chainId;

  // The resolver reads the caches the form shows, so both agree.
  const validationContext = useMemo((): LendBorrowValidationContext => {
    if (!isOnMarketChain || !address || !readArgs) return { readData: null };
    return {
      readData: async () => {
        // What the form shows: a keystroke must not start a read. The
        // limit is read again when the transaction starts.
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
          tokens,
          limit:
            positionData.borrowRoom === undefined
              ? undefined
              : getBorrowLimit({
                  room: positionData.borrowRoom,
                  liquidity: market.availableLiquidity,
                }),
          etherBalance: walletData.balances.native,
          isSmartAccount: isAA,
          // the token of the amount is known only to the resolver
          getGasCost: (token) =>
            composeMaxTxCost({
              gasLimit: getLendBorrowGasLimit(token),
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
    LendBorrowFormValues,
    LendBorrowValidationContext,
    LendBorrowFormValidatedValues
  >({
    defaultValues: { amount: null, token: tokens[0] ?? TOKEN_SYMBOLS.weth },
    mode: 'onChange',
    context: validationContext,
    resolver: useLatestResolver(lendBorrowFormResolver),
  });
  const { control, getValues, setValue, trigger, reset, formState } = form;
  const { isSubmitting } = formState;

  const { preview } = useShownBorrow(marketId, null);
  const shownMax = preview.limit?.max;

  // The limit goes down as the debt grows. An amount that was the whole
  // limit follows it, so it does not become an amount over the limit.
  const shownMaxRef = useRef(shownMax);
  useEffect(() => {
    // a pending transaction keeps its amount; the check runs again after it
    if (isSubmitting) return;
    const compared = {
      amount: getValues('amount'),
      previousMax: shownMaxRef.current,
      nextMax: shownMax,
    };
    const followedAmount = getFollowedMaxDown(compared);
    shownMaxRef.current = getComparedMax(compared);
    if (followedAmount !== undefined)
      setValue('amount', followedAmount || null, { shouldValidate: true });
  }, [shownMax, isSubmitting, getValues, setValue]);

  // A stale error would keep the submit blocked after the data changed.
  const token = useWatch({ control, name: 'token' });
  const checkedData = [
    address,
    isAA,
    token,
    shownMax,
    preview.limit?.isLiquidityLimited,
    wallet?.balances.native,
    maxGasPrice,
  ].join(':');
  useRevalidateOnNewData({
    checkedData,
    hasAmount: () => getValues('amount') !== null,
    isSubmitting,
    trigger,
  });

  const blockReason = getBorrowBlockReason({
    isBanned: position?.banned === true,
    isPaused: snapshot?.isPaused ?? false,
    isFrozen: snapshot?.isFrozen ?? false,
  });
  const status = useMemo(
    (): FormStatus => ({
      disabledReason:
        !readArgs || tokens.length === 0
          ? generalErrorTexts.form.unavailable()
          : blockReason,
      hasWallet: isOnMarketChain,
    }),
    [readArgs, tokens, blockReason, isOnMarketChain],
  );

  const borrow = useLendBorrow({
    readArgs,
    analytics: isLendMarketTracked(marketId) ? LEND_BORROW_EVENTS : undefined,
    onRetry: retryFire,
  });

  const controller = useMemo(
    (): FormControllerContextValueType<
      LendBorrowFormValues,
      LendBorrowFormValidatedValues
    > => ({
      onSubmit: borrow,
      // keep the token
      onReset: ({ token: currentToken }) =>
        reset({ amount: null, token: currentToken }),
      retryEvent,
    }),
    [borrow, reset, retryEvent],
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
