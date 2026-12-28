import { useMemo } from 'react';
import { useConfig, type Config } from 'wagmi';

import {
  useDappStatus,
  useLidoSDK,
  useTxFlow,
  type TxFlow,
} from 'modules/web3';

import { useTransactionStageModal } from './transaction-stage-modal';

import type { Address } from 'viem';
import type { ModalDispatchers } from './types';

export type TxSubmitTools = {
  account: Address;
  txFlow: TxFlow;
  lidoSDK: ReturnType<typeof useLidoSDK>;
  /** for reads on another chain than the wallet's */
  wagmiConfig: Config;
} & ModalDispatchers;

/**
 * Hook-backed tools for submit. Modal dispatchers only: its open state
 * would renew the tools on every stage. Null without an account.
 */
export const useTxSubmitTools = (): TxSubmitTools | null => {
  const { address: account } = useDappStatus();
  const txFlow = useTxFlow();
  const lidoSDK = useLidoSDK();
  const wagmiConfig = useConfig();
  const { dispatchTransactionModal, dispatchAsyncModal, startTransactionRun } =
    useTransactionStageModal();
  return useMemo(
    () =>
      account
        ? {
            account,
            txFlow,
            lidoSDK,
            wagmiConfig,
            dispatchTransactionModal,
            dispatchAsyncModal,
            startTransactionRun,
          }
        : null,
    [
      account,
      txFlow,
      lidoSDK,
      wagmiConfig,
      dispatchTransactionModal,
      dispatchAsyncModal,
      startTransactionRun,
    ],
  );
};
