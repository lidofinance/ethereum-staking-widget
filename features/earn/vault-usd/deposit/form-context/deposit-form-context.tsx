import { useMemo, type PropsWithChildren } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { useConfig as useWagmiConfig } from 'wagmi';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { useDappStatus, useStablecoinBalance } from 'modules/web3';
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
import { useVaultFormStatus } from 'features/earn/shared/vault-form-ui';
import {
  useRevalidateAmount,
  type VaultFormValidationContext,
} from 'features/earn/shared/vault-form-resolver';

import { useUsdVaultAvailable } from '../../hooks/use-vault-available';
import { USD_VAULT_DEPOSIT_TOKEN_SYMBOLS } from '../../consts';
import { asUsdDepositToken } from '../../utils';
import { useUsdVaultDepositBlockedMessage } from '../deposit-blocked-message';
import { useUsdVaultDeposit } from '../hooks/use-deposit';
import { useUsdVaultPreviewDeposit } from '../hooks/use-preview-deposit';
import { readStablecoinBalances } from '../hooks/stablecoin-balance-query-options';
import { usdVaultDepositFormResolver } from './validation';

import type {
  USDDepositFormData,
  USDDepositFormValidatedValues,
  USDDepositFormValues,
} from './types';

export const UsdVaultDepositFormProvider = ({
  children,
}: PropsWithChildren) => {
  const queryClient = useQueryClient();
  const wagmiConfig = useWagmiConfig();
  const { address, chainId, isDappActive } = useDappStatus();
  const { retryEvent } = useFormControllerRetry();

  // Reads the cache the form shows. A fetch happens only when it is empty.
  // A new token or balance starts a new check, see useRevalidateAmount.
  const context = useMemo(
    (): VaultFormValidationContext<USDDepositFormData> => ({
      readData:
        isDappActive && address
          ? async () => ({
              balances: await readStablecoinBalances(queryClient, wagmiConfig, {
                chainId,
                account: address,
              }),
            })
          : null,
    }),
    [isDappActive, address, chainId, queryClient, wagmiConfig],
  );

  const form = useForm<
    USDDepositFormValues,
    VaultFormValidationContext<USDDepositFormData>,
    USDDepositFormValidatedValues
  >({
    defaultValues: { amount: null, token: TOKEN_SYMBOLS.usdc, referral: null },
    mode: 'onChange',
    context,
    resolver: useLatestResolver(usdVaultDepositFormResolver),
  });

  const tokenSymbol = useWatch({ control: form.control, name: 'token' });
  const amount = useWatch({ control: form.control, name: 'amount' });
  const { data: balance } = useStablecoinBalance({
    token: asUsdDepositToken(tokenSymbol),
  });
  useRevalidateAmount(form, `${tokenSymbol}:${String(balance)}`);

  const { isUsdVaultAvailable } = useUsdVaultAvailable();
  const status = useVaultFormStatus({
    isVaultAvailable: isUsdVaultAvailable,
    blockedMessage: useUsdVaultDepositBlockedMessage(tokenSymbol),
  });

  // The deposit is held to the quote the form shows.
  const { quote, refetchQuote } = useUsdVaultPreviewDeposit({
    amount,
    token: asUsdDepositToken(tokenSymbol),
  });
  const { deposit } = useUsdVaultDeposit({
    onRetry: retryEvent.fire,
    shownQuote: quote,
    refetchQuote,
  });

  const { setValue, reset } = form;
  useQueryParamsReferralForm({ setValue });
  useQueryParamsTokenForm<USDDepositFormValues>({
    setValue,
    tokens: USD_VAULT_DEPOSIT_TOKEN_SYMBOLS,
  });

  const controller = useMemo(
    (): FormControllerContextValueType<
      USDDepositFormValues,
      USDDepositFormValidatedValues
    > => ({
      onSubmit: (values) =>
        deposit({ ...values, token: asUsdDepositToken(values.token) }),
      // Keep the token and the referral. Reset only the amount.
      onReset: ({ token, referral }) =>
        reset({ amount: null, token, referral }),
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
