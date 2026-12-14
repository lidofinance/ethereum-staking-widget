import { renderToStaticMarkup } from 'react-dom/server';

import {
  propsOf,
  runOneStep,
  stagesDispatch,
} from 'shared/test-utils/tx-stages-test-utils';

import {
  GGV_WITHDRAW_STEP,
  ggvWithdrawModalStages,
  ggvWithdrawSuccessContent,
} from '../ggv-bulk-withdraw-modal-stages';
import {
  GGV_CANCEL_STEP,
  ggvCancelModalStages,
  ggvCancelSuccessContent,
} from '../ggv-withdraw-cancel-modal-stages';

import type { ReactElement } from 'react';

const SHARES = 6n * 10n ** 18n;
const RECEIVED = 5n * 10n ** 18n;

describe('ggvWithdrawSuccessContent', () => {
  it('shows the received WETH and the burned GG', () => {
    const content = ggvWithdrawSuccessContent(SHARES, RECEIVED);

    expect(content.title).toBe('Withdrawal was successful');
    expect(propsOf(content.subTitle)).toMatchObject({
      amount: RECEIVED,
      symbol: 'WETH',
    });
    const description = renderToStaticMarkup(
      content.description as ReactElement,
    );
    expect(description).toContain('You exchanged');
    expect(description).toContain('GG');
    expect(description).toContain('for WETH');
  });

  it('shows no WETH line when the balance change is unknown', () => {
    const content = ggvWithdrawSuccessContent(SHARES, undefined);

    expect(content.subTitle).toBe(false);
    expect(content.description).toBeTruthy();
  });
});

describe('ggvWithdrawModalStages', () => {
  it('shows the GG shares on the step', async () => {
    const { shown, dispatch } = stagesDispatch();
    const stages = ggvWithdrawModalStages({
      dispatch,
      chainId: 1,
      amount: SHARES,
      success: ggvWithdrawSuccessContent(SHARES, RECEIVED),
    });
    await runOneStep(stages, GGV_WITHDRAW_STEP);

    const [sign] = shown;
    expect(sign).toMatchObject({ title: 'You are withdrawing' });
    expect(propsOf(sign && 'subTitle' in sign && sign.subTitle)).toMatchObject({
      amount: SHARES,
      symbol: 'GG',
    });
    expect(shown.at(-1)).toMatchObject({
      type: 'success',
      title: 'Withdrawal was successful',
    });
  });
});

describe('ggvCancelSuccessContent', () => {
  it('shows the new GG balance', () => {
    const content = ggvCancelSuccessContent(SHARES);

    expect(content.title).toBe('Your new balance');
    expect(content.description).toBe('Withdrawal cancel was successful');
    expect(propsOf(content.subTitle)).toMatchObject({
      amount: SHARES,
      symbol: 'GG',
    });
  });

  it('shows no balance when its read failed', () => {
    expect(ggvCancelSuccessContent(undefined)).toEqual({
      title: 'Withdrawal cancelled',
    });
  });
});

describe('ggvCancelModalStages', () => {
  it('shows the request amount in wstETH on the step', async () => {
    const { shown, dispatch } = stagesDispatch();
    const stages = ggvCancelModalStages({
      dispatch,
      chainId: 1,
      amount: RECEIVED,
      success: ggvCancelSuccessContent(SHARES),
    });
    await runOneStep(stages, GGV_CANCEL_STEP);

    const [sign] = shown;
    expect(sign).toMatchObject({ title: 'You are cancelling a withdrawal' });
    expect(propsOf(sign && 'subTitle' in sign && sign.subTitle)).toMatchObject({
      amount: RECEIVED,
      symbol: 'wstETH',
    });
  });
});
