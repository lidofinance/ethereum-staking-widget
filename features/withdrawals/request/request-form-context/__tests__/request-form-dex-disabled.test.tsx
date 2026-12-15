import { renderToStaticMarkup } from 'react-dom/server';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { walletNotConnectedResult } from 'shared/hook-form/validation/validation-error';
import { TOKENS_TO_WITHDRAWLS } from 'features/withdrawals/types/tokens-withdrawable';

import { RequestFormValidationResolver } from '../validators';
import type {
  RequestFormInputType,
  RequestFormValidationAsyncContextType,
  RequestFormValidationContextType,
} from '../types';

const asyncContext: RequestFormValidationAsyncContextType = {
  minUnstakeSteth: 100n,
  minUnstakeWSteth: 100n,
  balanceSteth: 1_000_000n,
  balanceWSteth: 1_000_000n,
  maxAmountPerRequestSteth: 1_000n,
  maxAmountPerRequestWSteth: 1_000n,
  stethTotalSupply: 10_000_000n,
  maxRequestCount: 256,
};

const buildForm = (
  isWithdrawalDexEnabled: boolean,
  mode: RequestFormInputType['mode'],
) => {
  const context: RequestFormValidationContextType = {
    isWalletActive: true,
    isWithdrawalDexEnabled,
    asyncContext: Promise.resolve(asyncContext),
    setIntermediateValidationResults: () => undefined,
  };
  let form!: UseFormReturn<
    RequestFormInputType,
    RequestFormValidationContextType
  >;
  const Probe = () => {
    form = useForm<RequestFormInputType, RequestFormValidationContextType>({
      defaultValues: {
        amount: null,
        token: TOKENS_TO_WITHDRAWLS.stETH,
        mode,
        requests: null,
      },
      context,
      resolver: RequestFormValidationResolver,
      mode: 'onChange',
    });
    return null;
  };
  renderToStaticMarkup(<Probe />);
  return form;
};

const submit = async (
  isWithdrawalDexEnabled: boolean,
  mode: RequestFormInputType['mode'],
) => {
  const form = buildForm(isWithdrawalDexEnabled, mode);
  const onSubmit = vi.fn();
  const onInvalid = vi.fn();
  form.setValue('amount', 2_500n);
  await form.handleSubmit(onSubmit, onInvalid)();
  return { onSubmit, onInvalid };
};

describe('request form submit with a real useForm and resolver', () => {
  it('submits split requests in dex mode when dex is disabled', async () => {
    const { onSubmit, onInvalid } = await submit(false, 'dex');

    expect(onInvalid).not.toHaveBeenCalled();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const values = onSubmit.mock.calls[0][0] as RequestFormInputType;
    expect(values.amount).toBe(2_500n);
    expect(values.requests).toEqual([1_000n, 1_000n, 500n]);
  });

  it('splits dex mode exactly like lido mode when dex is disabled', async () => {
    const dex = await submit(false, 'dex');
    const lido = await submit(false, 'lido');

    expect(lido.onSubmit).toHaveBeenCalledTimes(1);
    expect(dex.onSubmit.mock.calls[0][0]).toEqual({
      ...lido.onSubmit.mock.calls[0][0],
      mode: 'dex',
    });
  });

  it('does not submit in dex mode when dex is enabled', async () => {
    const { onSubmit, onInvalid } = await submit(true, 'dex');

    expect(onSubmit).not.toHaveBeenCalled();
    expect(onInvalid).toHaveBeenCalledTimes(1);
    const errors = onInvalid.mock.calls[0][0];
    expect(errors.requests).toMatchObject(
      walletNotConnectedResult('requests').errors.requests,
    );
  });
});
