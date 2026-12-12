import { FormSubmitButton } from 'shared/hook-form';

import { useRequestsWarning } from './requests-info';
import {
  useWithdrawalRouteState,
  type WithdrawalFormInputValues,
} from './withdrawal-form-context';

// every field the resolver reports on, in the order they matter
const ERROR_FIELDS = ['amount', 'tokenIn', 'mode'] as const;

export const Submit = () => {
  const { route, chainId } = useWithdrawalRouteState();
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
      {route?.ui.submitLabel ?? 'Request withdrawal'}
    </FormSubmitButton>
  );
};
