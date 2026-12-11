import { getPrettyChainName } from 'modules/web3';

import { FormSubmitButton } from 'shared/hook-form';

import {
  useStakeRouteState,
  type StakeFormInputValues,
} from './stake-form-context';

// every field the resolver reports on, in the order they matter
const ERROR_FIELDS = ['amount', 'tokenOut', 'tokenIn', 'referral'] as const;

export const Submit = () => {
  const { route, chainId, info } = useStakeRouteState();
  const warning =
    info?.isPoolRefilling &&
    `There isn’t enough liquidity in the pool on ${getPrettyChainName(chainId)} for this amount right now. You can wait ~1 hour for the pool to be refilled with wstETH.`;
  return (
    <FormSubmitButton<StakeFormInputValues>
      errorFields={ERROR_FIELDS}
      chainId={chainId}
      operationLabel="stake"
      warning={warning}
      data-testid="stakeSubmitBtn"
    >
      {route?.ui.submitLabel ?? 'Stake'}
    </FormSubmitButton>
  );
};
