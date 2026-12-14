import {
  propsOf,
  runOneStep,
  stagesDispatch,
} from 'shared/test-utils/tx-stages-test-utils';

import { withdrawModalStages } from '../withdraw-modal-stages';

const AMOUNT = 3n * 10n ** 18n;
const STEP = 'redeem';

type Data = { instant: boolean };

const run = async (data: Data) => {
  const { shown, dispatch } = stagesDispatch();
  const stages = withdrawModalStages<Data>({
    dispatch,
    chainId: 1,
    stepId: STEP,
    amount: AMOUNT,
    token: 'streth',
    willReceiveToken: 'wsteth',
    isInstant: (landed) => !!landed?.instant,
  });
  await runOneStep(stages, STEP, data);
  return shown;
};

describe('withdrawModalStages', () => {
  it('shows the sign and pending stages of the given step', async () => {
    const shown = await run({ instant: false });

    expect(shown.map((action) => action.type)).toEqual([
      'loading',
      'loading',
      'success',
    ]);
    expect(shown[0]).toMatchObject({ title: 'You are requesting withdrawal' });
    expect(shown[1]).toMatchObject({ title: 'Sending withdrawal request' });
    expect(
      propsOf(shown[0] && 'subTitle' in shown[0] && shown[0].subTitle),
    ).toMatchObject({ amount: AMOUNT, symbol: 'strETH' });
  });

  it('says the withdrawal is complete when the instant queue took it', async () => {
    const shown = await run({ instant: true });

    expect(shown.at(-1)).toMatchObject({
      type: 'success',
      title: 'Withdrawal completed',
      description: 'Withdrawn instantly',
    });
  });

  it('says what to claim later for a queued request', async () => {
    const shown = await run({ instant: false });

    expect(shown.at(-1)).toMatchObject({
      type: 'success',
      title: 'Withdrawal request has been sent',
      description: 'Your wstETH will be ready to claim shortly',
    });
  });
});
