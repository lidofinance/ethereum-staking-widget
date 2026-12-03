import { verifyQuote } from '../../../../../utils';
import type {
  WrapRouteSubmissionBase,
  WrapRouteSubmitResult,
  WrapRouteSubmitTools,
  WrapRouteValues,
} from '../../../types';
import { WRAP_STEP, wrapModalStages } from '../../shared';

type L2UnwrapData = {
  // read here, not from the route context: a retry after a landed
  // approval must not approve again
  needsApprove: boolean;
};

/** the SDK calls it the stETH token's wrap */
export const submitL2Unwrap = async (
  values: WrapRouteValues,
  submission: WrapRouteSubmissionBase,
  tools: WrapRouteSubmitTools,
): Promise<WrapRouteSubmitResult> => {
  const { amount, tokenIn } = values;
  const { l2 } = tools.lidoSDKL2;
  const props = { value: amount };

  const result = await tools.txFlow<L2UnwrapData>({
    transaction: { label: 'Unwrap', token: tokenIn.token, amount },

    prepare: async () => {
      await verifyQuote(submission);
      return {
        needsApprove:
          (await l2.getWstethForWrapAllowance(tools.account)) < amount,
      };
    },
    // AA wallets sign approve + unwrap as one batch, EOAs one by one
    callsFn: async ({ data }) => [
      data.needsApprove && {
        stepId: WRAP_STEP.approve,
        ...(await l2.approveWstethForWrapPopulateTx(props)),
      },
      {
        stepId: WRAP_STEP.convert,
        ...(await l2.wrapWstethToStethPopulateTx(props)),
      },
    ],
    sendStep: (step, callback) =>
      step.stepId === WRAP_STEP.approve
        ? l2.approveWstethForWrap({ ...props, callback })
        : l2.wrapWstethToSteth({ ...props, callback }),
    ...wrapModalStages<L2UnwrapData>(values, submission, tools),
  });

  return { isSuccess: result.isSuccess };
};
