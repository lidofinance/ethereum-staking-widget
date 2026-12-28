import type { TxFlowContext, TxFlowResult } from 'modules/web3';

import { WETH_UNWRAP_STEP, wethFlowPartialResultGuard } from './weth-unwrap';

const CHAIN_ID = 1;

const flowResult = (
  isSuccess: boolean,
  status: TxFlowContext['status'],
): TxFlowResult<unknown> => ({
  ctx: { calls: [], status, isAA: false, data: undefined },
  isSuccess,
  isInterrupted: false,
  isAborted: false,
});

describe('wethFlowPartialResultGuard', () => {
  it('a failure after the WETH unwrap landed switches the form to ETH', () => {
    expect(
      wethFlowPartialResultGuard(
        flowResult(false, { [WETH_UNWRAP_STEP]: 'done' }),
        CHAIN_ID,
      ),
    ).toEqual({
      isSuccess: false,
      nextValues: { tokenIn: { chainId: CHAIN_ID, token: 'eth' } },
    });
  });

  it('an unwrap with its receipt in counts as landed', () => {
    expect(
      wethFlowPartialResultGuard(
        flowResult(false, { [WETH_UNWRAP_STEP]: 'settled' }),
        CHAIN_ID,
      ).nextValues,
    ).toEqual({ tokenIn: { chainId: CHAIN_ID, token: 'eth' } });
  });

  it('a failure before the unwrap landed keeps WETH', () => {
    expect(
      wethFlowPartialResultGuard(
        flowResult(false, { [WETH_UNWRAP_STEP]: 'sent' }),
        CHAIN_ID,
      ).nextValues,
    ).toBeUndefined();
  });

  it('a flow that landed resets the form, nothing to follow', () => {
    expect(
      wethFlowPartialResultGuard(
        flowResult(true, { [WETH_UNWRAP_STEP]: 'done', last: 'done' }),
        CHAIN_ID,
      ),
    ).toEqual({ isSuccess: true, nextValues: undefined });
  });
});
