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

import { useSTGAvailable } from '../../hooks/use-stg-available';
import {
  stgPositionQueryOptions,
  useSTGPosition,
} from '../../hooks/use-stg-position';
import { useSTGWithdrawBlockedMessage } from '../stg-withdraw-blocked-message';
import { useSTGWithdraw } from '../hooks/use-stg-withdraw';
import { stgWithdrawFormResolver } from './validation';

import type {
  STGWithdrawFormData,
  STGWithdrawFormValidatedValues,
  STGWithdrawFormValues,
} from '../types';

export const STGWithdrawFormProvider = ({ children }: PropsWithChildren) => {
  const queryClient = useQueryClient();
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const { strethSharesBalance } = useSTGPosition();
  const { isSTGAvailable } = useSTGAvailable();
  const blockedMessage = useSTGWithdrawBlockedMessage();
  const status = useVaultFormStatus({
    isVaultAvailable: isSTGAvailable,
    blockedMessage,
  });
  const { retryEvent } = useFormControllerRetry();
  const { withdrawSTG } = useSTGWithdraw(retryEvent.fire);

  // Reads the cache the form shows. A fetch happens only when it is empty.
  // A new balance starts a new check, see useRevalidateAmount.
  const context = useMemo(
    (): VaultFormValidationContext<STGWithdrawFormData> => ({
      readData:
        isDappActive && address
          ? async () => {
              const { strethSharesBalance } = await queryClient.query({
                ...stgPositionQueryOptions(publicClientMainnet, address),
                staleTime: 'static',
              });
              return { sharesBalance: strethSharesBalance };
            }
          : null,
    }),
    [isDappActive, address, queryClient, publicClientMainnet],
  );

  const form = useForm<
    STGWithdrawFormValues,
    VaultFormValidationContext<STGWithdrawFormData>,
    STGWithdrawFormValidatedValues
  >({
    defaultValues: { amount: null },
    mode: 'onChange',
    context,
    resolver: useLatestResolver(stgWithdrawFormResolver),
  });
  useRevalidateAmount(form, String(strethSharesBalance));

  const controller = useMemo(
    (): FormControllerContextValueType<
      STGWithdrawFormValues,
      STGWithdrawFormValidatedValues
    > => ({ onSubmit: withdrawSTG, retryEvent }),
    [withdrawSTG, retryEvent],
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
