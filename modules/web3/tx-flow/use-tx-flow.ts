import { useCallback, useEffect, useId } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { invalidateBalanceReads } from 'modules/query';
import { useAddressValidation } from 'providers/address-validation-provider';

import { useAA } from '../hooks/use-aa';
import { useDappStatus } from '../hooks/use-dapp-status';
// the concrete files, not the provider barrel: that one leads back here
import { useLidoSDK } from '../web3-provider/lido-sdk';
import { useLidoSDKL2 } from '../web3-provider/lido-sdk-l2';
import { useSendAACalls } from './use-send-aa-calls';
import { TxSentDataUnavailableError } from '../utils/errors';
import { runTxFlow } from './run-tx-flow';
import { useTransactionManager } from '../transaction-manager';
import { waitForBlock } from './tx-block';
import { resultOfError, resultOfFlow } from './transaction-result';

import type { TxFlow, TxFlowArgs } from './types';

type UseTxFlowArgs = {
  // Before a flow reads anything, wait until the RPC serves the block of the
  // last tx this hook got into one. An RPC can lag behind the receipt it
  // returned (MetaMask answers `latest` reads at a block it polls every 20s),
  // so a retry right after an approval would read the old allowance and
  // approve again. Fail-open: see `waitForBlock`. On by default: only a flow
  // whose reads cannot be affected by its own previous tx may turn it off
  waitForPrevPendingTx?: boolean;
};

/**
 * Hook to handle the transaction flow for both Account Abstraction (AA) and standard transactions.
 * It manages transaction lifecycle callbacks for various stages.
 * The state machine itself lives in {@link runTxFlow}.
 *
 * @returns A function that initiates the transaction flow with the provided arguments and stage callbacks.
 *
 */
export const useTxFlow = ({
  waitForPrevPendingTx = true,
}: UseTxFlowArgs = {}): TxFlow => {
  const { isAA } = useAA();
  const sendAACalls = useSendAACalls();
  const { validateAddress } = useAddressValidation();
  const { address, chainId: dappChainId } = useDappStatus();
  const queryClient = useQueryClient();
  // the client the flows read with, on the chain they send on
  const { core: l1core } = useLidoSDK();
  const { core: l2core, isL2 } = useLidoSDKL2();
  const core = isL2 ? l2core : l1core;
  // `isAA` is read for the dapp chain: the flow must send on it
  const isAAChainMatched = core.chainId === dappChainId;

  // the hook's transactions stop being followed once it unmounts
  const manager = useTransactionManager();
  const owner = useId();
  useEffect(() => () => manager.release(owner), [manager, owner]);

  return useCallback(
    async <TData = undefined>(args: TxFlowArgs<TData>) => {
      const { chainId, publicClient } = core;
      invariant(
        isAAChainMatched,
        'the batch support must be read for the chain the flow sends on',
      );
      const tx = manager.startTransaction(
        {
          ...args.transaction,
          chainId,
          from: address,
          type: isAA ? 'bundle' : 'eoa',
        },
        owner,
      );

      // no account, nothing of its own to wait for
      const scope = address ? { chainId, address } : null;

      const onTxBlock = (blockNumber: bigint | undefined) => {
        // nothing to record without a block number
        if (typeof blockNumber === 'bigint') tx.recordBlock(blockNumber);
      };

      const waitForPrevTx = async () => {
        const block = scope && manager.getPendingBlock(scope);
        if (!block) return;
        const isReached = await waitForBlock({
          getLatestBlockNumber: async () =>
            (await publicClient.getBlock({ blockTag: 'latest' })).number,
          blockNumber: block.blockNumber,
          isCurrent: tx.isCurrent,
        });
        // caught up: later flows skip the read until another tx lands
        if (isReached) manager.markBlockServed(block);
      };

      // A transaction that was sent but never read back may have changed
      // balances, allowances and requests under the forms: refetch the
      // balances and what the caller scoped, or everything the UI holds, so
      // the state is current even before the reload it asks for
      const refetchOnUnknownOutcome = (error: unknown) => {
        if (!(error instanceof TxSentDataUnavailableError)) return;
        const { refetchScope } = args;
        if (!refetchScope) {
          void queryClient.invalidateQueries();
          return;
        }
        void invalidateBalanceReads(queryClient);
        for (const queryKey of refetchScope) {
          void queryClient.invalidateQueries({ queryKey });
        }
      };
      try {
        const result = await runTxFlow<TData>(args, {
          isAA,
          address,
          validateAddress,
          sendAACalls,
          isCurrent: tx.isCurrent,
          onTxBlock,
          onTxSent: tx.recordSent,
          waitForPrevTx: waitForPrevPendingTx ? waitForPrevTx : undefined,
        });
        refetchOnUnknownOutcome(result.error);
        tx.finish(resultOfFlow(result));
        return result;
      } catch (error) {
        refetchOnUnknownOutcome(error);
        tx.finish(resultOfError(error));
        throw error;
      }
    },
    [
      isAA,
      sendAACalls,
      validateAddress,
      address,
      queryClient,
      core,
      isAAChainMatched,
      waitForPrevPendingTx,
      manager,
      owner,
    ],
  );
};
