import { config } from 'config';
import { TOKENS } from 'consts/tokens';
import { useQueryParamsAmountForm } from 'shared/hooks/use-query-values-form';
import { useTokenFollowsChain } from 'shared/hook-form';

import {
  createRoutedFormContext,
  useFormRouting,
  useRoutedForm,
} from '../../../utils';
import { useWithdrawalDex } from '../../withdrawal-dex';
import {
  withdrawalRouting,
  type WithdrawalRouteSpec,
} from '../withdrawal-routes';
import { getDefaultMode, useModeFollowsDexSwitch } from './form-features';
import { withdrawalFormResolver } from './validation';

import type { FC, PropsWithChildren } from 'react';
import type {
  WithdrawalFormInputValues,
  WithdrawalFormValidatedInputValues,
  WithdrawalFormValidationContext,
} from './types';

const DEFAULT_VALUES: WithdrawalFormInputValues = {
  amount: null,
  tokenIn: { token: TOKENS.steth, chainId: config.defaultChain },
  mode: 'lido',
};

const { RoutedFormProvider, useRouteState, useRoutedFormContext } =
  createRoutedFormContext<
    WithdrawalRouteSpec,
    WithdrawalFormInputValues,
    WithdrawalFormValidationContext,
    WithdrawalFormValidatedInputValues
  >(withdrawalRouting);

/** the route state of the current values */
export const useWithdrawalRouteState = useRouteState;

export const useWithdrawalFormContext = useRoutedFormContext;

/** stETH or wstETH on L1 into the queue, or a DEX swap (the default mode
 * on the DEX's L2s); the token picks the route */
export const WithdrawalFormContext: FC<PropsWithChildren> = ({ children }) => {
  const routing = useFormRouting(withdrawalRouting);
  const { isAvailable: isDexAvailable } = useWithdrawalDex();

  const routedForm = useRoutedForm({
    routing,
    // the server render already shows the mode the page opens in
    defaultValues: { ...DEFAULT_VALUES, mode: getDefaultMode(isDexAvailable) },
    resolver: withdrawalFormResolver,
  });

  const { form } = routedForm;

  // withdrawals are on L1s: the token follows the wallet to another L1
  useTokenFollowsChain({ form, name: 'tokenIn', tokenList: 'withdrawable' });
  useQueryParamsAmountForm(form);
  useModeFollowsDexSwitch(form);

  return <RoutedFormProvider {...routedForm}>{children}</RoutedFormProvider>;
};
