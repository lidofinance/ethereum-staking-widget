import { TransactionCallbackStage } from '@lidofinance/lido-ethereum-sdk/core';

import type { ReactElement } from 'react';
import type { Hash } from 'viem';
import type { StageCallbacks, TxFlowContext } from 'modules/web3';
import type { TransactionModalAction } from 'shared/transaction-stage-modal/types';

export const STAGES_TX: Hash = `0x${'1'.repeat(64)}`;

/** a dispatch for a stages config, and the actions it got */
export const stagesDispatch = () => {
  const shown: TransactionModalAction[] = [];
  const dispatch = (action: TransactionModalAction) => {
    shown.push(action);
  };
  return { shown, dispatch };
};

/** an EOA signs the one step, it lands, and the flow read `data` */
export const runOneStep = async <TData>(
  stages: StageCallbacks<TData>,
  stepId: string,
  data?: TData,
) => {
  const ctx: TxFlowContext<TData> = {
    stepId,
    calls: [{ stepId, to: '0x0' }],
    status: {},
    isAA: false,
    data: data as TData,
  };
  const common = { isAA: false, ctx };
  await stages.onSign?.({ stage: TransactionCallbackStage.SIGN, ...common });
  await stages.onReceipt?.({
    stage: TransactionCallbackStage.RECEIPT,
    txHashOrCallId: STAGES_TX,
    ...common,
  });
  await stages.onSuccess?.({
    stage: TransactionCallbackStage.DONE,
    txHash: STAGES_TX,
    ...common,
  });
};

/** the props of a stage's node, e.g. a TxAmount line */
export const propsOf = <TProps = { amount: bigint; symbol: string }>(
  node: unknown,
) => (node as ReactElement<TProps>).props;
