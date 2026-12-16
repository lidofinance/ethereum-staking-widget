import { useWatch } from 'react-hook-form';

import { FormSubmitButton, useUnavailableChainName } from 'shared/hook-form';

import { errorTexts } from '../utils';
import {
  WRAP_FORM_TOKENS,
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
  const unavailableChain = useUnavailableChainName(WRAP_FORM_TOKENS);
  const warning =
    unavailableChain && errorTexts.wrap.form.chainUnavailable(unavailableChain);
  return (
    <FormSubmitButton<WrapFormInputValues>
      errorFields={ERROR_FIELDS}
      chainId={chainId}
      operationLabel={isUnwrap(tokenIn) ? 'unwrap' : 'wrap'}
      warning={warning}
      data-testid={isUnwrap(tokenIn) ? 'unwrapSubmitBtn' : 'wrapBtn'}
    >
      {route?.ui.submitLabel ?? 'Wrap'}
    </FormSubmitButton>
  );
};
