import { useMemo, type PropsWithChildren } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { FormStatusContext, useLatestResolver } from 'shared/hook-form';
import {
  FormControllerProvider,
  useFormControllerRetry,
  type FormControllerContextValueType,
} from 'shared/hook-form/form-controller';
import { useVaultFormStatus } from 'features/earn/shared/vault-form-ui';
import {
  useRevalidateAmount,
  type VaultFormValidationContext,
} from 'features/earn/shared/vault-form-resolver';

import { useDVVAvailable } from '../../hooks/use-dvv-available';
import {
  dvvPositionQueryOptions,
  useDVVPosition,
} from '../../hooks/use-dvv-position';
import { useDVVWithdrawBlockedMessage } from '../dvv-withdraw-blocked-message';
import { useDVVWithdraw } from '../hooks/use-dvv-withdraw';
import { dvvWithdrawalFormResolver } from './validation';

import type {
  DVVWithdrawalFormData,
  DVVWithdrawalFormValidatedValues,
  DVVWithdrawalFormValues,
} from '../types';

export const DVVWithdrawFormProvider = ({ children }: PropsWithChildren) => {
  const queryClient = useQueryClient();
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const { sharesBalance } = useDVVPosition();
  const { isDVVAvailable } = useDVVAvailable();
  const blockedMessage = useDVVWithdrawBlockedMessage();
  const status = useVaultFormStatus({
    isVaultAvailable: isDVVAvailable,
    blockedMessage,
  });
  const { retryEvent } = useFormControllerRetry();
  const { withdrawDVV } = useDVVWithdraw(retryEvent.fire);

  // Reads the cache the form shows. A fetch happens only when it is empty.
  // A new balance starts a new check, see useRevalidateAmount.
  const context = useMemo(
    (): VaultFormValidationContext<DVVWithdrawalFormData> => ({
      readData:
        isDappActive && address
          ? async () => {
              const { sharesBalance } = await queryClient.query({
                ...dvvPositionQueryOptions(publicClientMainnet, address),
                staleTime: 'static',
              });
              return { sharesBalance };
            }
          : null,
    }),
    [isDappActive, address, queryClient, publicClientMainnet],
  );

  const form = useForm<
    DVVWithdrawalFormValues,
    VaultFormValidationContext<DVVWithdrawalFormData>,
    DVVWithdrawalFormValidatedValues
  >({
    defaultValues: { amount: null },
    mode: 'onChange',
    context,
    resolver: useLatestResolver(dvvWithdrawalFormResolver),
  });
  useRevalidateAmount(form, String(sharesBalance));

  const controller = useMemo(
    (): FormControllerContextValueType<
      DVVWithdrawalFormValues,
      DVVWithdrawalFormValidatedValues
    > => ({ onSubmit: withdrawDVV, retryEvent }),
    [withdrawDVV, retryEvent],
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
