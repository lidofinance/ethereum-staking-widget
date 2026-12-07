import type { PopulatedTransaction } from '@lidofinance/lido-ethereum-sdk/core';

import { verifyQuote } from '../../../../../utils';
import type {
  WrapRouteSubmissionBase,
  WrapRouteSubmitResult,
  WrapRouteSubmitTools,
  WrapRouteValues,
} from '../../../types';
import { WRAP_STEP, wrapModalStages } from '../../shared';

type L1WrapStethData = {
  // read here, not from the route context: a retry after a landed
  // approval must not approve again
  needsApprove: boolean;
};

export const submitL1WrapSteth = async (
  values: WrapRouteValues,
  submission: WrapRouteSubmissionBase,
  tools: WrapRouteSubmitTools,
): Promise<WrapRouteSubmitResult> => {
  const { amount, tokenIn } = values;
  const { wrap } = tools.lidoSDK;
  const props = { value: amount };

  const result = await tools.txFlow<L1WrapStethData>({
    transaction: { label: 'Wrap', token: tokenIn.token, amount },

    prepare: async () => {
      await verifyQuote(submission);
      return {
        needsApprove:
          (await wrap.getStethForWrapAllowance(tools.account)) < amount,
      };
    },
    // AA wallets sign approve + wrap as one batch, EOAs one by one
    callsFn: async ({ data }) => [
      data.needsApprove && {
        stepId: WRAP_STEP.approve,
        // the SDK types the approval wider than the call it returns
        ...((await wrap.approveStethForWrapPopulateTx(
          props,
        )) as PopulatedTransaction),
      },
      { stepId: WRAP_STEP.convert, ...(await wrap.wrapStethPopulateTx(props)) },
    ],
    sendStep: (step, callback) =>
      step.stepId === WRAP_STEP.approve
        ? wrap.approveStethForWrap({ ...props, callback })
        : wrap.wrapSteth({ ...props, callback }),
    ...wrapModalStages<L1WrapStethData>(values, submission, tools),
  });

  return { isSuccess: result.isSuccess };
};
