import { useMemo, type PropsWithChildren } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';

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

import { useEthVaultAvailable } from '../../hooks/use-vault-available';
import {
  ethVaultPositionQueryOptions,
  useEthVaultPosition,
} from '../../hooks/use-position';
import { useEthVaultWithdraw } from '../hooks/use-withdraw';
import { useEthVaultPreviewWithdraw } from '../hooks/use-preview-withdraw';
import { ethVaultWithdrawFormResolver } from './validation';

import type {
  EthVaultWithdrawFormData,
  EthVaultWithdrawFormValidatedValues,
  EthVaultWithdrawFormValues,
} from './types';

export const EthVaultWithdrawFormProvider = ({
  children,
}: PropsWithChildren) => {
  const queryClient = useQueryClient();
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const { earnethSharesBalance } = useEthVaultPosition();
  const { isEthVaultAvailable, isWithdrawEnabled, withdrawPauseReasonText } =
    useEthVaultAvailable();
  const status = useVaultFormStatus({
    isVaultAvailable: isEthVaultAvailable,
    blockedMessage: getWithdrawBlockedMessage({
      isVaultAvailable: isEthVaultAvailable,
      isWithdrawEnabled,
      withdrawPauseReasonText,
    }),
  });
  const { retryEvent } = useFormControllerRetry();

  // Reads the cache the form shows. A fetch happens only when it is empty.
  // A new balance starts a new check, see useRevalidateAmount.
  const context = useMemo(
    (): VaultFormValidationContext<EthVaultWithdrawFormData> => ({
      readData:
        isDappActive && address
          ? async () => {
              const { earnethSharesBalance } = await queryClient.query({
                ...ethVaultPositionQueryOptions(publicClientMainnet, address),
                staleTime: 'static',
              });
              return { sharesBalance: earnethSharesBalance };
            }
          : null,
    }),
    [isDappActive, address, queryClient, publicClientMainnet],
  );

  const form = useForm<
    EthVaultWithdrawFormValues,
    VaultFormValidationContext<EthVaultWithdrawFormData>,
    EthVaultWithdrawFormValidatedValues
  >({
    defaultValues: { amount: null },
    mode: 'onChange',
    context,
    resolver: useLatestResolver(ethVaultWithdrawFormResolver),
  });
  useRevalidateAmount(form, String(earnethSharesBalance));

  const amount = useWatch({ control: form.control, name: 'amount' });
  // the quote the form displays; the withdrawal is held to it
  const { quote, refetchQuote } = useEthVaultPreviewWithdraw({
    shares: amount,
  });
  const { withdraw } = useEthVaultWithdraw({
    onRetry: retryEvent.fire,
    shownQuote: quote,
    refetchQuote,
  });

  const controller = useMemo(
    (): FormControllerContextValueType<
      EthVaultWithdrawFormValues,
      EthVaultWithdrawFormValidatedValues
    > => ({ onSubmit: withdraw, retryEvent }),
    [withdraw, retryEvent],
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
