import { useContext, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  FormControllerContext,
  type FormControllerContextValueType,
} from 'shared/hook-form/form-controller';

import type { RequestFormInputType } from '../types';

import { TOKENS_TO_WITHDRAWLS } from '../../../types/tokens-withdrawable';

const state = vi.hoisted(() => ({
  useFormArgs: undefined as any,
  reset: vi.fn(),
  defaultValues: { amount: null, requests: null, mode: 'dex', token: 'stETH' },
}));

vi.mock('react-hook-form', () => ({
  useForm: (args: unknown) => {
    state.useFormArgs = args;
    return {
      reset: state.reset,
      watch: () => ['stETH', null],
      formState: { defaultValues: state.defaultValues },
    };
  },
  FormProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock('../use-request-form-data-context-value', () => ({
  useRequestFormDataContextValue: () => ({
    balanceSteth: 1n,
    balanceWSteth: 2n,
    revalidateRequestFormData: vi.fn(),
  }),
}));
vi.mock('../use-validation-context', () => ({
  useValidationContext: () => ({}),
}));
vi.mock('features/withdrawals/hooks', () => ({
  useWithdrawalRequest: () => ({
    allowance: 0n,
    request: vi.fn(),
    isApprovalFlow: false,
    isApprovalFlowLoading: false,
    isTokenLocked: false,
  }),
}));
vi.mock(
  'shared/hook-form/form-controller/use-form-controller-retry-delegate',
  () => ({
    useFormControllerRetry: () => ({
      retryEvent: undefined,
      retryFire: vi.fn(),
    }),
  }),
);
vi.mock('utils/track-matomo-event', () => ({ trackMatomoEvent: vi.fn() }));

import { RequestFormProvider } from '../request-form-context';

// Renders the provider and returns the controller context it exposes
const render = () => {
  const result: {
    controller: FormControllerContextValueType<RequestFormInputType> | null;
  } = { controller: null };
  const Probe = () => {
    result.controller = useContext(FormControllerContext);
    return null;
  };
  renderToStaticMarkup(
    <RequestFormProvider>
      <Probe />
    </RequestFormProvider>,
  );
  return result;
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('RequestFormProvider', () => {
  it('defaults to the dex mode and the stETH token', () => {
    render();

    expect(state.useFormArgs.defaultValues).toEqual({
      amount: null,
      token: TOKENS_TO_WITHDRAWLS.stETH,
      mode: 'dex',
      requests: null,
    });
  });

  it('keeps the passed mode and token on reset', () => {
    const { controller } = render();

    controller?.onReset?.({
      amount: 5n,
      token: TOKENS_TO_WITHDRAWLS.wstETH,
      mode: 'lido',
      requests: null,
    });

    expect(state.reset).toHaveBeenCalledWith({
      ...state.defaultValues,
      mode: 'lido',
      token: TOKENS_TO_WITHDRAWLS.wstETH,
    });
  });
});
