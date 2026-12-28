import {
  propsOf,
  runOneStep,
  stagesDispatch,
} from 'shared/test-utils/tx-stages-test-utils';

import {
  STG_DEPOSIT_CANCEL_STEP,
  stgDepositCancelModalStages,
} from '../stg-deposit-cancel-modal-stages';
import {
  STG_DEPOSIT_CLAIM_STEP,
  stgDepositClaimModalStages,
} from '../stg-deposit-claim-modal-stages';

const AMOUNT = 2n * 10n ** 18n;
const subTitleOf = (action: unknown) =>
  propsOf((action as { subTitle?: unknown }).subTitle);

describe('stgDepositClaimModalStages', () => {
  it('shows the claimed strETH shares', async () => {
    const { shown, dispatch } = stagesDispatch();
    const stages = stgDepositClaimModalStages({
      dispatch,
      chainId: 1,
      amount: AMOUNT,
    });
    await runOneStep(stages, STG_DEPOSIT_CLAIM_STEP);

    expect(shown.at(-1)).toMatchObject({
      type: 'success',
      title: 'Claim complete',
    });
    expect(subTitleOf(shown.at(-1))).toMatchObject({
      amount: AMOUNT,
      symbol: 'strETH',
    });
  });
});

describe('stgDepositCancelModalStages', () => {
  it('shows the cancelled amount in the deposit token', async () => {
    const { shown, dispatch } = stagesDispatch();
    const stages = stgDepositCancelModalStages({
      dispatch,
      chainId: 1,
      amount: AMOUNT,
      token: 'WETH',
    });
    await runOneStep(stages, STG_DEPOSIT_CANCEL_STEP);

    expect(shown.at(-1)).toMatchObject({
      type: 'success',
      title: 'Deposit request has been cancelled',
    });
    expect(subTitleOf(shown.at(-1))).toMatchObject({
      amount: AMOUNT,
      symbol: 'WETH',
    });
  });
});
