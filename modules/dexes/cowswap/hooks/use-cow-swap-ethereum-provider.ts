import { useCallback, useEffect, useMemo, useRef } from 'react';
import { EthereumProvider } from '@cowprotocol/widget-react';
import { createPublicClient, http, isAddressEqual } from 'viem';
import { useConnection, useWalletClient } from 'wagmi';

import { useDappStatus, useIsLedgerLive } from 'modules/web3';
import { useAddressValidation } from 'providers/address-validation-provider';

import type { NetworkTxConfig } from '../guards/tx';
import type { CowSwapSession, SigningHelpTip } from '../guards/trade';
import type { SignedOrderModalControls } from '../guards/signed-order';
import { createCowSwapProvider } from '../utils';

type UseCowSwapEthereumProviderArgs = {
  // starts the provider's session; cleanup revokes it
  startSession: () => CowSwapSession;
  openTransactionGuardModal: (reason: string) => Promise<void>;
  openSigningErrorModal: (
    reason: string,
    helpTip?: SigningHelpTip,
  ) => Promise<void>;
  signedOrderModal: SignedOrderModalControls;
  getNetworkTxConfig: (chainId: number) => NetworkTxConfig | undefined;
  appCode: string;
  // the widget's network selector; without it the widget stays on the app's chain
  switchChain?: (chainId: number) => Promise<void>;
};

// a signature check waits this long for the RPC, then retries once before asking the user
const SIGNATURE_CHECK_RPC_TIMEOUT_MS = 5_000;

export const useCowSwapEthereumProvider = ({
  startSession,
  openTransactionGuardModal,
  openSigningErrorModal,
  signedOrderModal,
  getNetworkTxConfig,
  appCode,
  switchChain,
}: UseCowSwapEthereumProviderArgs): {
  provider: EthereumProvider | undefined;
  // wallet is on the dapp chain but its client is not ready yet
  isProviderPending: boolean;
} => {
  const { address, chainId, walletChainId } = useDappStatus();
  // keyed by the account: a client fetched for the previous one is never reused
  const { data: walletClient } = useWalletClient({ account: address });
  const { connector } = useConnection();
  const isLedgerLive = useIsLedgerLive();
  const { validateAddress } = useAddressValidation();

  // Per-instance cleanup functions
  const cleanupFnsRef = useRef<Set<() => void>>(new Set());

  const runCleanup = useCallback(() => {
    for (const fn of cleanupFnsRef.current) {
      try {
        fn();
      } catch (error) {
        console.error('[useCowSwapEthereumProvider] Cleanup error:', error);
      }
    }
    cleanupFnsRef.current.clear();
  }, []);

  // clean up on unmount
  useEffect(() => {
    return () => {
      runCleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return useMemo(() => {
    // Clear previous cleanups when dependencies change
    runCleanup();

    // resolved from the same chainId the validators receive
    const networkTxConfig = getNetworkTxConfig(chainId);
    // no wallet, another chain or no config: the widget renders without a provider
    if (walletChainId !== chainId || !networkTxConfig) {
      return { provider: undefined, isProviderPending: false };
    }
    // the client is still loading or belongs to the previous account or chain
    if (
      !walletClient ||
      !connector ||
      !address ||
      walletClient.chain.id !== chainId ||
      !isAddressEqual(walletClient.account.address, address)
    ) {
      return { provider: undefined, isProviderPending: true };
    }

    const addFrameCleanup = (fn: () => void) => {
      cleanupFnsRef.current.add(fn);
    };
    // public RPC: the wallet transport is untrusted, /api/rpc blocks EIP-1271 checks
    const publicClient = createPublicClient({
      chain: walletClient.chain,
      transport: http(undefined, {
        timeout: SIGNATURE_CHECK_RPC_TIMEOUT_MS,
        retryCount: 1,
      }),
      ccipRead: false,
    });
    const session = startSession();
    addFrameCleanup(session.revoke);
    // a modal of an ended session cancels its flow
    addFrameCleanup(signedOrderModal.close);

    const provider = createCowSwapProvider({
      walletClient,
      publicClient,
      connector,
      chainId,
      isLedgerLive,
      networkTxConfig,
      appCode,
      session,
      validateAddress,
      openTransactionGuardModal,
      openSigningErrorModal,
      switchChain,
      signedOrderModal,
      addCleanup: addFrameCleanup,
    });
    return { provider, isProviderPending: false };
  }, [
    runCleanup,
    getNetworkTxConfig,
    chainId,
    walletChainId,
    walletClient,
    connector,
    address,
    startSession,
    isLedgerLive,
    appCode,
    validateAddress,
    openTransactionGuardModal,
    openSigningErrorModal,
    switchChain,
    signedOrderModal,
  ]);
};
