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

import { useGGVAvailable } from '../../hooks/use-ggv-available';
import {
  ggvPositionQueryOptions,
  useGGVPosition,
} from '../../hooks/use-ggv-position';
import { useGGVWithdrawBlockedMessage } from '../ggv-withdraw-blocked-message';
import { useGGVBulkWithdraw } from '../hooks/use-ggv-bulk-withdraw';
import {
  ggvBulkWithdrawalStateQueryOptions,
  useGGVBulkWithdrawalState,
} from '../hooks/use-ggv-bulk-withdrawal-state';
import { ggvWithdrawalFormResolver } from './validation';

import type {
  GGVWithdrawalFormData,
  GGVWithdrawalFormValidatedValues,
  GGVWithdrawalFormValues,
} from '../types';

export const GGVWithdrawFormProvider = ({ children }: PropsWithChildren) => {
  const queryClient = useQueryClient();
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const { sharesBalance } = useGGVPosition();
  const { data: bulkState } = useGGVBulkWithdrawalState();
  const { isGGVAvailable } = useGGVAvailable();
  const blockedMessage = useGGVWithdrawBlockedMessage();
  const status = useVaultFormStatus({
    isVaultAvailable: isGGVAvailable,
    blockedMessage,
  });
  const { retryEvent } = useFormControllerRetry();
  const { withdrawGGV } = useGGVBulkWithdraw(retryEvent.fire);

  // Reads the cache the form shows. A fetch happens only when it is empty.
  // New data starts a new check, see useRevalidateAmount.
  const context = useMemo(
    (): VaultFormValidationContext<GGVWithdrawalFormData> => ({
      readData:
        isDappActive && address
          ? async () => {
              const [position, state] = await Promise.all([
                queryClient.query({
                  ...ggvPositionQueryOptions(publicClientMainnet, address),
                  staleTime: 'static',
                }),
                queryClient.query({
                  ...ggvBulkWithdrawalStateQueryOptions(
                    publicClientMainnet,
                    address,
                  ),
                  staleTime: 'static',
                }),
              ]);
              return {
                sharesBalance: position.sharesBalance,
                withdrawCapacity: state.withdrawCapacity,
                minimumShares: state.minimumShares,
              };
            }
          : null,
    }),
    [isDappActive, address, queryClient, publicClientMainnet],
  );

  const form = useForm<
    GGVWithdrawalFormValues,
    VaultFormValidationContext<GGVWithdrawalFormData>,
    GGVWithdrawalFormValidatedValues
  >({
    defaultValues: { amount: null },
    mode: 'onChange',
    context,
    resolver: useLatestResolver(ggvWithdrawalFormResolver),
  });
  // the vault liquidity changes without a change in the user balance
  useRevalidateAmount(
    form,
    [sharesBalance, bulkState?.withdrawCapacity, bulkState?.minimumShares].join(
      ',',
    ),
  );

  const controller = useMemo(
    (): FormControllerContextValueType<
      GGVWithdrawalFormValues,
      GGVWithdrawalFormValidatedValues
    > => ({ onSubmit: withdrawGGV, retryEvent }),
    [withdrawGGV, retryEvent],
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
