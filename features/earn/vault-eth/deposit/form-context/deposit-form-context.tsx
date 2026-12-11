import { useCallback, useMemo, type PropsWithChildren } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { useConfig } from 'wagmi';

import { useDappStatus } from 'modules/web3';
import { FormStatusContext, useLatestResolver } from 'shared/hook-form';
import {
  FormControllerProvider,
  useFormControllerRetry,
  type FormControllerContextValueType,
} from 'shared/hook-form/form-controller';
import {
  useQueryParamsReferralForm,
  useQueryParamsTokenForm,
} from 'shared/hooks/use-query-values-form';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import { useVaultFormStatus } from 'features/earn/shared/vault-form-ui';
import {
  useRevalidateAmount,
  type VaultFormValidationContext,
} from 'features/earn/shared/vault-form-resolver';

import { useEthVaultAvailable } from '../../hooks/use-vault-available';
import { asEthDepositToken } from '../../utils';
import { ETH_VAULT_DEPOSIT_TOKEN_SYMBOLS_FORM } from '../../consts';
import { useEthVaultDepositBlockedMessage } from '../deposit-blocked-message';
import { useEthVaultDeposit } from '../hooks/use-deposit';
import { useEthVaultPreviewDeposit } from '../hooks/use-preview-deposit';
import {
  readEthVaultDepositBalances,
  useEthVaultDepositBalance,
} from '../hooks/use-deposit-balance';
import { ethVaultDepositFormResolver } from './validation';

import type {
  ETHDepositFormData,
  ETHDepositFormValidatedValues,
  ETHDepositFormValues,
} from './types';

export const EthVaultDepositFormProvider = ({
  children,
}: PropsWithChildren) => {
  const queryClient = useQueryClient();
  const config = useConfig();
  const { address, chainId, isDappActive } = useDappStatus();
  const { isEthVaultAvailable } = useEthVaultAvailable();
  const { retryEvent } = useFormControllerRetry();

  // Reads the cache the form shows. A fetch happens only when it is empty.
  // A new token or balance starts a new check, see useRevalidateAmount.
  const context = useMemo(
    (): VaultFormValidationContext<ETHDepositFormData> => ({
      readData:
        isDappActive && address
          ? async () => ({
              balances: await readEthVaultDepositBalances({
                queryClient,
                config,
                chainId,
                address,
              }),
            })
          : null,
    }),
    [isDappActive, address, queryClient, config, chainId],
  );

  const form = useForm<
    ETHDepositFormValues,
    VaultFormValidationContext<ETHDepositFormData>,
    ETHDepositFormValidatedValues
  >({
    defaultValues: { amount: null, token: TOKEN_SYMBOLS.eth, referral: null },
    mode: 'onChange',
    context,
    resolver: useLatestResolver(ethVaultDepositFormResolver),
  });

  const token = useWatch({ control: form.control, name: 'token' });
  const amount = useWatch({ control: form.control, name: 'amount' });
  const balance = useEthVaultDepositBalance(token);
  useRevalidateAmount(form, `${token}:${String(balance)}`);

  const blockedMessage = useEthVaultDepositBlockedMessage(token);
  const status = useVaultFormStatus({
    isVaultAvailable: isEthVaultAvailable,
    blockedMessage,
  });

  useQueryParamsReferralForm(form);
  useQueryParamsTokenForm<ETHDepositFormValues>({
    setValue: form.setValue,
    tokens: ETH_VAULT_DEPOSIT_TOKEN_SYMBOLS_FORM,
  });

  // the quote the form displays; the deposit is held to it
  const { quote, refetchQuote } = useEthVaultPreviewDeposit({
    amount,
    token: asEthDepositToken(token),
  });
  const { deposit } = useEthVaultDeposit({
    onRetry: retryEvent.fire,
    shownQuote: quote,
    refetchQuote,
  });

  const onSubmit = useCallback(
    (values: ETHDepositFormValidatedValues) =>
      deposit({ ...values, token: asEthDepositToken(values.token) }),
    [deposit],
  );

  const { reset } = form;
  const controller = useMemo(
    (): FormControllerContextValueType<
      ETHDepositFormValues,
      ETHDepositFormValidatedValues
    > => ({
      onSubmit,
      // keep the chosen token and the referral for the next deposit
      onReset: ({ token, referral }) =>
        reset({ amount: null, token, referral }),
      retryEvent,
    }),
    [onSubmit, reset, retryEvent],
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
