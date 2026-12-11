import { useWatch } from 'react-hook-form';

import { FormSubmitButton } from 'shared/hook-form';

import {
  useWrapFormContext,
  useWrapRouteState,
  type WrapFormInputValues,
} from './wrap-form-context';
import { isUnwrap } from './wrap-routes';

// every field the resolver reports on, in the order they matter
const ERROR_FIELDS = ['amount', 'tokenIn', 'referral'] as const;

export const Submit = () => {
  const { route, chainId } = useWrapRouteState();
  const { control } = useWrapFormContext();
  const tokenIn = useWatch({ control, name: 'tokenIn' });
  return (
    <FormSubmitButton<WrapFormInputValues>
      errorFields={ERROR_FIELDS}
      chainId={chainId}
      operationLabel={isUnwrap(tokenIn) ? 'unwrap' : 'wrap'}
      data-testid={isUnwrap(tokenIn) ? 'unwrapSubmitBtn' : 'wrapBtn'}
    >
      {route?.ui.submitLabel ?? 'Wrap'}
    </FormSubmitButton>
  );
};
