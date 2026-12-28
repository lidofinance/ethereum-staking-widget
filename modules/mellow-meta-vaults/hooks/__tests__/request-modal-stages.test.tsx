import {
  propsOf,
  runOneStep,
  stagesDispatch,
} from 'shared/test-utils/tx-stages-test-utils';

import {
  claimModalStages,
  depositCancelModalStages,
} from '../request-modal-stages';

const AMOUNT = 5n * 10n ** 17n;
const titlesOf = (shown: ReturnType<typeof stagesDispatch>['shown']) =>
  shown.map((action) => ('title' in action ? action.title : action.type));

describe('claimModalStages', () => {
  it('shows the claim stages for the step the flow names', async () => {
    const { shown, dispatch } = stagesDispatch();
    const stages = claimModalStages({
      dispatch,
      chainId: 1,
      stepId: 'claim-withdrawal',
      amount: AMOUNT,
      token: 'wsteth',
    });
    await runOneStep(stages, 'claim-withdrawal');

    expect(titlesOf(shown)).toEqual([
      'You are claiming',
      'Claiming in progress',
      'Claim complete',
    ]);
    const success = shown.at(-1);
    expect(
      propsOf(success && 'subTitle' in success && success.subTitle),
    ).toMatchObject({ amount: AMOUNT, symbol: 'wstETH' });
  });

  it('fails loudly for a step it has no texts for', async () => {
    const { dispatch } = stagesDispatch();
    const stages = claimModalStages({
      dispatch,
      chainId: 1,
      stepId: 'claim-withdrawal',
      amount: AMOUNT,
      token: 'wsteth',
    });

    await expect(runOneStep(stages, 'claim-deposit')).rejects.toThrow(
      'claim-deposit',
    );
  });
});

describe('depositCancelModalStages', () => {
  it('shows the cancel stages for the step the flow names', async () => {
    const { shown, dispatch } = stagesDispatch();
    const stages = depositCancelModalStages({
      dispatch,
      chainId: 1,
      stepId: 'cancel',
      amount: AMOUNT,
      token: 'weth',
    });
    await runOneStep(stages, 'cancel');

    expect(titlesOf(shown)).toEqual([
      'You are cancelling a deposit request',
      'Cancelling deposit request',
      'Deposit request has been cancelled',
    ]);
  });
});
