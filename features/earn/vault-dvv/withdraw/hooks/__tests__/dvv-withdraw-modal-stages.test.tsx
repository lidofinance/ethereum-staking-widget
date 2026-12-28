import {
  propsOf,
  runOneStep,
  stagesDispatch,
} from 'shared/test-utils/tx-stages-test-utils';

import {
  DVV_WITHDRAW_STEP,
  dvvWithdrawModalStages,
  dvvWithdrawSuccessContent,
} from '../dvv-withdraw-modal-stages';

const SHARES = 4n * 10n ** 18n;
const BALANCE = 9n * 10n ** 18n;

describe('dvvWithdrawSuccessContent', () => {
  it('shows the new wstETH balance', () => {
    const content = dvvWithdrawSuccessContent(BALANCE);

    expect(content.title).toBe('Your new balance');
    expect(content.description).toBe('Withdrawal was successful');
    expect(propsOf(content.subTitle)).toMatchObject({
      amount: BALANCE,
      symbol: 'wstETH',
    });
  });

  it('shows no balance when its read failed', () => {
    expect(dvvWithdrawSuccessContent(undefined)).toEqual({
      title: 'Your wstETH balance was updated',
    });
  });
});

describe('dvvWithdrawModalStages', () => {
  it('shows the DVstETH shares on the step and the given success', async () => {
    const { shown, dispatch } = stagesDispatch();
    const stages = dvvWithdrawModalStages({
      dispatch,
      chainId: 1,
      amount: SHARES,
      success: dvvWithdrawSuccessContent(BALANCE),
    });
    await runOneStep(stages, DVV_WITHDRAW_STEP);

    const [sign] = shown;
    expect(sign).toMatchObject({ title: 'You are requesting withdrawal' });
    expect(propsOf(sign && 'subTitle' in sign && sign.subTitle)).toMatchObject({
      amount: SHARES,
      symbol: 'DVstETH',
    });
    expect(shown.at(-1)).toMatchObject({
      type: 'success',
      title: 'Your new balance',
    });
  });
});
