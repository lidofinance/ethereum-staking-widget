import { ToastError } from '@lidofinance/lido-ui';

export enum DefaultValidationErrorTypes {
  VALIDATE = 'VALIDATE',
  UNHANDLED = 'UNHANDLED',
}

export const isValidationErrorTypeValidate = (type?: string) =>
  type === DefaultValidationErrorTypes.VALIDATE;

export const isValidationErrorTypeUnhandled = (type?: string) =>
  type === DefaultValidationErrorTypes.UNHANDLED;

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
    this.type = type ?? DefaultValidationErrorTypes.VALIDATE;
    this.payload = payload ?? {};
  }
}

type HandleResolverValidationErrorOptions = {
  // if the form shows the error itself, then no toast is needed
  silent?: boolean;
};

export const handleResolverValidationError = (
  error: unknown,
  formName: string,
  fallbackErrorField: string,
  { silent = false }: HandleResolverValidationErrorOptions = {},
) => {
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
    ToastError('Unknown validation error. Please try again later.', {
      toastId: 'VALIDATION_ERROR',
      hideProgressBar: true,
      closeOnClick: true,
      position: 'bottom-left',
    });
  }

  return {
    values: {},
    errors: {
      // for general errors we use 'requests' field
      // cause non-fields get ignored and form is still considerate valid
      [fallbackErrorField]: {
        type: DefaultValidationErrorTypes.UNHANDLED,
        message: 'unknown validation error',
      },
    },
  };
};
