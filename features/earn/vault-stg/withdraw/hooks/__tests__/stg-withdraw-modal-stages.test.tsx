import { TransactionCallbackStage } from '@lidofinance/lido-ethereum-sdk/core';

import {
  propsOf,
  runOneStep,
  stagesDispatch,
} from 'shared/test-utils/tx-stages-test-utils';

import {
  STG_WITHDRAW_CLAIM_STEP,
  stgWithdrawClaimModalStages,
} from '../stg-withdraw-claim-modal-stages';
import {
  STG_WITHDRAW_STEP,
  stgWithdrawModalStages,
} from '../stg-withdraw-modal-stages';

const ASSETS = 7n * 10n ** 17n;
const subTitleOf = (action: unknown) =>
  propsOf((action as { subTitle?: unknown }).subTitle);

describe('stgWithdrawModalStages', () => {
  it('reads the amount when a stage shows, not when the stages are built', async () => {
    const { shown, dispatch } = stagesDispatch();
    // the flow's prepare reads the amount after the stages are built
    const prepared: { assets?: bigint } = {};
    const getAssets = vi.fn(() => {
      if (prepared.assets === undefined) throw new Error('read too early');
      return prepared.assets;
    });
    const stages = stgWithdrawModalStages({ dispatch, chainId: 1, getAssets });
    expect(getAssets).not.toHaveBeenCalled();
    prepared.assets = ASSETS;
    await runOneStep(stages, STG_WITHDRAW_STEP);

    expect(shown.map(subTitleOf)).toEqual([
      expect.objectContaining({ amount: ASSETS, symbol: 'wstETH' }),
      expect.objectContaining({ amount: ASSETS, symbol: 'wstETH' }),
      expect.objectContaining({ amount: ASSETS, symbol: 'wstETH' }),
    ]);
    expect(shown.at(-1)).toMatchObject({
      type: 'success',
      title: 'Withdrawal request has been sent',
      description: 'Your wstETH will be ready to claim shortly',
    });
  });

  it('shows a failure before the amount is read', async () => {
    const { shown, dispatch } = stagesDispatch();
    const getAssets = vi.fn(() => {
      throw new Error('read too early');
    });
    const stages = stgWithdrawModalStages({ dispatch, chainId: 1, getAssets });
    await stages.onFailure?.({
      stage: TransactionCallbackStage.ERROR,
      error: new Error('Not enough ether for gas'),
      isAA: false,
      ctx: {
        stepId: undefined,
        calls: [{ stepId: STG_WITHDRAW_STEP, to: '0x0' }],
        status: {},
        isAA: false,
        data: undefined,
      },
    });

    expect(getAssets).not.toHaveBeenCalled();
    expect(shown.at(-1)).toMatchObject({
      type: 'error',
      title: 'Withdrawal request failed',
    });
  });
});

describe('stgWithdrawClaimModalStages', () => {
  it('shows the claimed wstETH', async () => {
    const { shown, dispatch } = stagesDispatch();
    const stages = stgWithdrawClaimModalStages({
      dispatch,
      chainId: 1,
      amount: ASSETS,
    });
    await runOneStep(stages, STG_WITHDRAW_CLAIM_STEP);

    expect(shown.at(-1)).toMatchObject({
      type: 'success',
      title: 'Claim complete',
    });
    expect(subTitleOf(shown.at(-1))).toMatchObject({
      amount: ASSETS,
      symbol: 'wstETH',
    });
  });
});
