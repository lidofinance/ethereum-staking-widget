import { useMemo } from 'react';

import {
  chainOfTokenIn,
  tokenOfTokenIn,
  createRouteRegistry,
  useNoPublicEnvironment,
  useWalletEnvironment,
  useTxSubmitTools,
  withTokenInAA,
  type FormRoutingConfig,
} from '../../../utils';

import { WITHDRAWAL_REQUESTS_QUERY_KEY } from '../../requests';
import { useMaxRequestCount } from '../../use-max-request-count';

import { useAllowanceFlow } from './allowance-flow';
import { requestRoute } from './routes/request';
import type {
  WithdrawalWalletEnvironment,
  WithdrawalRouteSpec,
  WithdrawalRouteSubmitTools,
} from './types';

const { resolve } = createRouteRegistry<WithdrawalRouteSpec>([requestRoute]);

/** the wallet environment, plus the requests a transaction may carry */
const useWithdrawalWalletEnvironment =
  (): WithdrawalWalletEnvironment | null => {
    const environment = useWalletEnvironment();
    const maxRequestCount = useMaxRequestCount();
    return useMemo(
      () => environment && { ...environment, maxRequestCount },
      [environment, maxRequestCount],
    );
  };

/** the submit tools, plus the allowance flow switch */
const useWithdrawalSubmitTools = (): WithdrawalRouteSubmitTools | null => {
  const tools = useTxSubmitTools();
  const { getIsForceAllowance, switchToAllowanceFlow } = useAllowanceFlow();
  return useMemo(
    () => tools && { ...tools, getIsForceAllowance, switchToAllowanceFlow },
    [tools, getIsForceAllowance, switchToAllowanceFlow],
  );
};

/** how the withdrawal form reaches its routes; see useFormRouting */
export const withdrawalRouting: FormRoutingConfig<
  WithdrawalRouteSpec,
  WithdrawalWalletEnvironment
> = {
  name: 'withdrawal',
  feature: 'withdrawals',
  pairFields: ['tokenIn'],
  resolve,
  chainOf: chainOfTokenIn,
  tokenOf: tokenOfTokenIn,
  usePublicEnvironment: useNoPublicEnvironment,
  useWalletEnvironment: useWithdrawalWalletEnvironment,
  useSubmitTools: useWithdrawalSubmitTools,
  toWalletDeps: withTokenInAA,
  // the requests are for ETH: the quote is the amount's value
  amountInEth: (_amount, quote) => quote?.amountOut ?? null,
  // the position card lists the requests
  alsoRefetchAfterSubmit: [[WITHDRAWAL_REQUESTS_QUERY_KEY]],
};
