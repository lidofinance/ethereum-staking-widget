import { useMemo, type PropsWithChildren } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { FormStatusContext, useLatestResolver } from 'shared/hook-form';
import {
  FormControllerProvider,
  useFormControllerRetry,
  type FormControllerContextValueType,
} from 'shared/hook-form/form-controller';
import {
  getWithdrawBlockedMessage,
  useVaultFormStatus,
} from 'features/earn/shared/vault-form-ui';
import {
  useRevalidateAmount,
  type VaultFormValidationContext,
} from 'features/earn/shared/vault-form-resolver';

import { useUsdVaultAvailable } from '../../hooks/use-vault-available';
import {
  usdVaultPositionQueryOptions,
  useUsdVaultPosition,
} from '../../hooks/use-position';
import { asUsdWithdrawToken } from '../../utils';
import { useUsdVaultWithdraw } from '../hooks/use-withdraw';
import { useUsdVaultPreviewWithdraw } from '../hooks/use-preview-withdraw';
import { usdVaultWithdrawFormResolver } from './validation';

import type {
  UsdVaultWithdrawFormData,
  UsdVaultWithdrawFormValidatedValues,
  UsdVaultWithdrawFormValues,
} from './types';

export const UsdVaultWithdrawFormProvider = ({
  children,
}: PropsWithChildren) => {
  const queryClient = useQueryClient();
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const { earnusdSharesBalance } = useUsdVaultPosition();
  const { isUsdVaultAvailable, isWithdrawEnabled, withdrawPauseReasonText } =
    useUsdVaultAvailable();
  const status = useVaultFormStatus({
    isVaultAvailable: isUsdVaultAvailable,
    blockedMessage: getWithdrawBlockedMessage({
      isVaultAvailable: isUsdVaultAvailable,
      isWithdrawEnabled,
      withdrawPauseReasonText,
    }),
  });
  const { retryEvent } = useFormControllerRetry();

  // Reads the cache the form shows. A fetch happens only when it is empty.
  // A new balance starts a new check, see useRevalidateAmount.
  const context = useMemo(
    (): VaultFormValidationContext<UsdVaultWithdrawFormData> => ({
      readData:
        isDappActive && address
          ? async () => {
              const { earnusdSharesBalance } = await queryClient.query({
                ...usdVaultPositionQueryOptions(publicClientMainnet, address),
                staleTime: 'static',
              });
              return { sharesBalance: earnusdSharesBalance };
            }
          : null,
    }),
    [isDappActive, address, queryClient, publicClientMainnet],
  );

  const form = useForm<
    UsdVaultWithdrawFormValues,
    VaultFormValidationContext<UsdVaultWithdrawFormData>,
    UsdVaultWithdrawFormValidatedValues
  >({
    defaultValues: { amount: null, token: TOKEN_SYMBOLS.usdc },
    mode: 'onChange',
    context,
    resolver: useLatestResolver(usdVaultWithdrawFormResolver),
  });
  useRevalidateAmount(form, String(earnusdSharesBalance));

  // The payout token selects the redeem queue.
  const tokenSymbol = useWatch({ control: form.control, name: 'token' });
  const amount = useWatch({ control: form.control, name: 'amount' });
  // The withdrawal is held to the quote the form shows for this token.
  const { quote, refetchQuote } = useUsdVaultPreviewWithdraw({
    shares: amount,
    token: asUsdWithdrawToken(tokenSymbol),
  });
  const { withdraw } = useUsdVaultWithdraw({
    onRetry: retryEvent.fire,
    token: asUsdWithdrawToken(tokenSymbol),
    shownQuote: quote,
    refetchQuote,
  });

  const { reset } = form;
  const controller = useMemo(
    (): FormControllerContextValueType<
      UsdVaultWithdrawFormValues,
      UsdVaultWithdrawFormValidatedValues
    > => ({
      onSubmit: async (values) => {
        // Do not send to the queue of a different token.
        invariant(
          values.token === tokenSymbol,
          '[UsdVaultWithdrawForm] withdraw token and redeem queue are out of sync',
        );
        return withdraw(values);
      },
      // Keep the payout token. Reset only the amount.
      onReset: (values) => reset({ amount: null, token: values.token }),
      retryEvent,
    }),
    [withdraw, tokenSymbol, reset, retryEvent],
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
