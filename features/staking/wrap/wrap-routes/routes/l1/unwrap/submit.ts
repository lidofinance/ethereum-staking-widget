import { verifyQuote } from '../../../../../utils';
import type {
  WrapQuote,
  WrapRouteSubmissionBase,
  WrapRouteSubmitResult,
  WrapRouteSubmitTools,
  WrapRouteValues,
} from '../../../types';
import { WRAP_STEP, wrapModalStages } from '../../shared';

/** L1 unwrap: wstETH into stETH, one call, after the quote is checked */
export const submitL1Unwrap = async (
  values: WrapRouteValues,
  submission: WrapRouteSubmissionBase,
  tools: WrapRouteSubmitTools,
): Promise<WrapRouteSubmitResult> => {
  const { amount, tokenIn } = values;
  const { wrap } = tools.lidoSDK;
  const props = { value: amount };

  const result = await tools.txFlow<WrapQuote>({
    transaction: { label: 'Unwrap', token: tokenIn.token, amount },

    // the data (the fresh quote) goes unused
    prepare: () => verifyQuote(submission),
    callsFn: async () => [
      { stepId: WRAP_STEP.convert, ...(await wrap.unwrapPopulateTx(props)) },
    ],
    sendStep: (_step, callback) => wrap.unwrap({ ...props, callback }),
    ...wrapModalStages<WrapQuote>(values, submission, tools),
  });

  return { isSuccess: result.isSuccess };
};
