import { verifyQuote } from '../../../../../utils';
import type {
  WrapQuote,
  WrapRouteSubmissionBase,
  WrapRouteSubmitResult,
  WrapRouteSubmitTools,
  WrapRouteValues,
} from '../../../types';
import { WRAP_STEP, wrapModalStages } from '../../shared';

/** the SDK calls it the stETH token's unwrap */
export const submitL2Wrap = async (
  values: WrapRouteValues,
  submission: WrapRouteSubmissionBase,
  tools: WrapRouteSubmitTools,
): Promise<WrapRouteSubmitResult> => {
  const { amount, tokenIn } = values;
  const { l2 } = tools.lidoSDKL2;
  const props = { value: amount };

  const result = await tools.txFlow<WrapQuote>({
    transaction: { label: 'Wrap', token: tokenIn.token, amount },

    // the data (the fresh quote) goes unused
    prepare: () => verifyQuote(submission),
    callsFn: async () => [
      {
        stepId: WRAP_STEP.convert,
        ...(await l2.unwrapStethPopulateTx(props)),
      },
    ],
    sendStep: (_step, callback) =>
      l2.unwrapStethToWsteth({ ...props, callback }),
    ...wrapModalStages<WrapQuote>(values, submission, tools),
  });

  return { isSuccess: result.isSuccess };
};
