import { toast } from '@lidofinance/lido-app-ui';

import type { FieldError } from 'react-hook-form';

export const VALIDATION_ERROR_TYPE = {
  validate: 'VALIDATE',
  unhandled: 'UNHANDLED',
  walletNotConnected: 'WALLET_NOT_CONNECTED',
} as const;

/** a failed resolver result: hook-form requires empty `values` with `errors` */
export type ResolverErrorResult = {
  values: Record<string, never>;
  errors: Record<string, FieldError & { payload?: Record<string, unknown> }>;
};

/** blocks submit without a message: submit buttons and inputs do not react to it */
export const walletNotConnectedResult = (
  field: string,
): ResolverErrorResult => ({
  values: {},
  errors: {
    [field]: { type: VALIDATION_ERROR_TYPE.walletNotConnected },
  },
});

export const isValidationErrorTypeValidate = (type?: string) =>
  type === VALIDATION_ERROR_TYPE.validate;

export const isValidationErrorTypeUnhandled = (type?: string) =>
  type === VALIDATION_ERROR_TYPE.unhandled;

export class ValidationError extends Error {
  field: string;
  type: string;
  payload: Record<string, unknown>;
  constructor(
    field: string,
    msg: string,
    type?: string,
    payload?: Record<string, unknown>,
  ) {
    super(msg);
    this.field = field;
    this.type = type ?? VALIDATION_ERROR_TYPE.validate;
    this.payload = payload ?? {};
  }
}

type HandleResolverValidationErrorOptions = {
  /** the form shows the error itself, no toast */
  silent?: boolean;
};

export const handleResolverValidationError = (
  error: unknown,
  formName: string,
  fallbackErrorField: string,
  { silent = false }: HandleResolverValidationErrorOptions = {},
): ResolverErrorResult => {
  if (error instanceof ValidationError) {
    return {
      values: {},
      errors: {
        [error.field]: {
          message: error.message,
          type: error.type,
          payload: error.payload,
        },
      },
    };
  }
  console.warn(`[${formName}] Unhandled validation error in resolver`, error);

  if (!silent) {
    toast(
      {
        title: 'Unknown validation error. Please try again later.',
        status: 'error',
      },
      { id: 'VALIDATION_ERROR' },
    );
  }

  return {
    values: {},
    errors: {
      // on a real field: an error on no field leaves the form valid
      [fallbackErrorField]: {
        type: VALIDATION_ERROR_TYPE.unhandled,
        message: 'unknown validation error',
      },
    },
  };
};
