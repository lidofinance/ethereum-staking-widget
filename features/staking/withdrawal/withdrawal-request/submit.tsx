import { FormSubmitButton } from '../../utils';

import { useRequestsWarning } from './requests-info';
import {
  useWithdrawalRouteState,
  type WithdrawalFormInputValues,
} from './withdrawal-form-context';
import { useApprovalKind } from './withdrawal-routes';

// every field the resolver reports on, in the order they matter
const ERROR_FIELDS = ['amount', 'tokenIn', 'mode'] as const;

export const Submit = () => {
  const { route, chainId, info } = useWithdrawalRouteState();
  // the approval is a transaction of its own: say so before it
  const isTokenLocked = useApprovalKind(info) === 'transaction';
  const label = isTokenLocked
    ? route?.ui.unlockSubmitLabel
    : route?.ui.submitLabel;
  const warning = useRequestsWarning();

  return (
    <FormSubmitButton<WithdrawalFormInputValues>
      errorFields={ERROR_FIELDS}
      // the picked token's L1, whatever chain the page stakes on
      chainId={chainId}
      operationLabel="request withdrawal"
      warning={warning}
      data-testid="requestButton"
    >
      {label ?? 'Request withdrawal'}
    </FormSubmitButton>
  );
};
