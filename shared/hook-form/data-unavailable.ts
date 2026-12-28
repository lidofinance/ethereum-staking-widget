import { toast } from '@lidofinance/lido-app-ui';

import { generalErrorTexts } from 'shared/error-texts';
import type { ResolverErrorResult } from 'shared/validation';

import { DATA_UNAVAILABLE_ERROR } from './use-submit-error';

/**
 * The data a check needs could not be read: one toast per form. The error
 * blocks this submit but not the button: submitting again reads again.
 */
export const dataUnavailableResult = (
  formName: string,
  field: string,
): ResolverErrorResult => {
  const message = generalErrorTexts.form.networkDataUnavailable();
  toast(
    { title: message, status: 'error' },
    { id: `${formName}-network-data`, assertive: true },
  );
  return {
    values: {},
    errors: { [field]: { type: DATA_UNAVAILABLE_ERROR, message } },
  };
};
