import { useMemo, type FC, type PropsWithChildren } from 'react';

import {
  useQueryParamsAmountForm,
  useQueryParamsReferralForm,
} from 'shared/hooks/use-query-values-form';

import {
  createRoutedFormContext,
  useFormRouting,
  useRoutedForm,
  useTokenFollowsChain,
} from '../../utils';
import { stakeRouting, type StakeRouteSpec } from '../stake-routes';

import {
  getStakeDefaultValues,
  useKeepTokenInRoutable,
  useKeepTokenOutRoutable,
  useQueryParamsTokenPairForm,
} from './form-features';
import type {
  StakeFormInputValues,
  StakeFormValidatedInputValues,
  StakeFormValidationContext,
} from './types';
import { useStakingTokenOutList } from './use-staking-token-out-list';
import { stakeFormResolver } from './validation';

const { RoutedFormProvider, useRouteState, useRoutedFormContext } =
  createRoutedFormContext<
    StakeRouteSpec,
    StakeFormInputValues,
    StakeFormValidationContext,
    StakeFormValidatedInputValues
  >(stakeRouting);

/** the route state of the current values: route, max, quote, info... */
export const useStakeRouteState = useRouteState;

export const useStakeFormContext = useRoutedFormContext;

/**
 * Stake form: the token pair picks a route (../stake-routes). Spans every
 * supported chain at once: tokens carry their own `chainId`.
 */
export const StakeFormContext: FC<PropsWithChildren> = ({ children }) => {
  const routing = useFormRouting(stakeRouting);
  const tokensOut = useStakingTokenOutList();

  const routedForm = useRoutedForm({
    routing,
    defaultValues: getStakeDefaultValues(tokensOut),
    context: useMemo(() => ({ tokensOut }), [tokensOut]),
    resolver: stakeFormResolver,
  });
  const { form } = routedForm;

  // tokenIn first: tokenOut follows it
  useKeepTokenInRoutable(form, tokensOut);
  useKeepTokenOutRoutable(form, tokensOut);
  useTokenFollowsChain({ form, name: 'tokenIn', tokenList: 'stakable' });
  useQueryParamsTokenPairForm(form, tokensOut);
  useQueryParamsReferralForm(form);
  useQueryParamsAmountForm(form);

  return <RoutedFormProvider {...routedForm}>{children}</RoutedFormProvider>;
};
