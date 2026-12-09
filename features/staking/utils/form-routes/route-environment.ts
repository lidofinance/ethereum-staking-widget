import { useMemo } from 'react';
import { useConfig, type Config } from 'wagmi';

import {
  useAA,
  useDappStatus,
  useLidoSDK,
  useLidoSDKL2,
  useTxFlow,
  type TxFlow,
} from 'modules/web3';
import {
  useTransactionStageModal,
  type ModalDispatchers,
} from 'shared/transaction-stage-modal';
import { isAtomicBatchSupported, type CapabilitiesByChain } from 'modules/web3';

import type { Address } from 'viem';
import type { TokenOnChain } from 'utils/token-on-chain';
import type { RouteClients } from './types';

export type WalletEnvironment = {
  account: Address;
  capabilities: CapabilitiesByChain;
};

/** null without an account */
export const useWalletEnvironment = (): WalletEnvironment | null => {
  const { address: account } = useDappStatus();
  // by chain: AA is resolved for tokenIn's chain, not the dapp chain
  const { data: capabilities } = useAA();
  return useMemo(
    () => (account ? { account, capabilities } : null),
    [account, capabilities],
  );
};

type TokenInPair = { tokenIn: TokenOnChain };

export const chainOfTokenIn = ({ tokenIn }: TokenInPair) => tokenIn.chainId;

export const tokenOfTokenIn = ({ tokenIn }: TokenInPair) => tokenIn.token;

export type TokenInWalletDeps<
  TPair extends TokenInPair,
  TWalletEnvironment extends WalletEnvironment,
> = TPair &
  RouteClients &
  TWalletEnvironment & {
    /**
     * atomic batches on tokenIn's chain: the wallet prices gas, may sponsor it
     */
    isAA: boolean;
  };

/** AA is decided on tokenIn's chain, not the dapp chain */
export const withTokenInAA = <
  TPair extends TokenInPair,
  TWalletEnvironment extends WalletEnvironment,
>(
  pair: TPair,
  environment: RouteClients & TWalletEnvironment,
): TokenInWalletDeps<TPair, TWalletEnvironment> => ({
  ...pair,
  ...environment,
  isAA: isAtomicBatchSupported(environment.capabilities, pair.tokenIn.chainId),
});

export type TxSubmitTools = {
  account: Address;
  txFlow: TxFlow;
  lidoSDK: ReturnType<typeof useLidoSDK>;
  /** for reads on another chain than the wallet's */
  wagmiConfig: Config;
} & ModalDispatchers;

/**
 * Hook-backed tools for submit. Modal dispatchers only: its open state
 * would renew the tools, and the routing, on every stage.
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

export type TxSubmitToolsWithL2 = TxSubmitTools & {
  /** on the wallet's chain */
  lidoSDKL2: ReturnType<typeof useLidoSDKL2>;
};

export const useTxSubmitToolsWithL2 = (): TxSubmitToolsWithL2 | null => {
  const tools = useTxSubmitTools();
  const lidoSDKL2 = useLidoSDKL2();
  return useMemo(() => tools && { ...tools, lidoSDKL2 }, [tools, lidoSDKL2]);
};
