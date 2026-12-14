import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
} from 'react';
import invariant from 'tiny-invariant';

import { useConnection } from 'wagmi';
import type { Chain } from 'wagmi/chains';

import {
  isSupportedL2Chain,
  isSupportedL2StakingChain,
  isSupportedL1Chain,
} from 'consts/chains';
import { config } from 'config';

import {
  getChainTypeByChainId,
  DAPP_CHAIN_TYPE,
  SupportedChainLabels,
  wagmiChainMap,
} from '../consts';

import { LidoSDKProvider } from './lido-sdk';
import { LidoSDKL2Provider } from './lido-sdk-l2';
import { useSwitchChain } from './switch-chain';

type RequestChangeChainOptions = {
  // false: the app stays on its chain when the wallet declines or fails the switch
  forceChainStateChange?: boolean;
};

type DappChainContextValue = {
  // Current DApp chain ID (may not match with wallet chain)
  chainId: number;
  setChainId: React.Dispatch<React.SetStateAction<number>>;
  // resolves whether the app moved to `newChainId`
  requestChangeChain: (
    newChainId: number,
    options?: RequestChangeChainOptions,
  ) => Promise<boolean>;
  isSwitchChainPending: boolean;
  canSwitchChain: boolean;
  chainType: DAPP_CHAIN_TYPE;

  // the configured default chain when this page supports it, else the page's first chain
  defaultChainId: number;
  wagmiChain: Chain;
  wagmiWalletChain: Chain | undefined;

  isChainIdOnL2: boolean;
  supportedChainIds: number[];
};

type UseDappChainValue = {
  isChainMatched: boolean;
  isSupportedChain: boolean;
  supportedChainLabels: SupportedChainLabels;
} & DappChainContextValue;

const DappChainContext = createContext<DappChainContextValue | null>(null);
DappChainContext.displayName = 'DappChainContext';

export const useDappChain = (): UseDappChainValue => {
  const context = useContext(DappChainContext);
  invariant(context, 'useDappChain was used outside of DappChainProvider');
  const { chainId: walletChain } = useConnection();

  return useMemo(() => {
    const supportedChainTypes = context.supportedChainIds
      .map(getChainTypeByChainId)
      .filter(
        (chainType, index, array) =>
          // duplicate/invalid pruning + stable order
          chainType && array.indexOf(chainType) === index,
      ) as DAPP_CHAIN_TYPE[];

    const MAINNET = 'Mainnet';

    const getChainLabelByType = (chainType: DAPP_CHAIN_TYPE) => {
      // all chain names for chainType
      const chainNamesForType = context.supportedChainIds
        .filter((id) => chainType == getChainTypeByChainId(id))
        .map((id) => wagmiChainMap[id])
        .map((chain) => (chain.testnet ? chain.name : MAINNET));

      // Example: Ethereum or Ethereum(Mainnet,Hoodi,Sepolia)
      return chainNamesForType.length === 1 && chainNamesForType[0] === MAINNET
        ? chainType
        : `${chainType}(${chainNamesForType.join(',')})`;
    };

    const supportedChainLabels = supportedChainTypes.reduce(
      (acc, chainType) => ({
        ...acc,
        [chainType]: getChainLabelByType(chainType),
      }),
      {},
    ) as SupportedChainLabels;

    return {
      ...context,
      isChainMatched: walletChain ? context.chainId === walletChain : true,
      isSupportedChain: walletChain
        ? context.supportedChainIds.includes(walletChain)
        : true,
      supportedChainLabels,
    };
  }, [context, walletChain]);
};

/**
 * Common logic for handling supported chains, including chain switching and maintaining the current chain state.
 */
const useSupportedChainLogic = (
  isChainSupported: (chainId: number) => boolean,
): DappChainContextValue => {
  // wagmi state for the connected wallet
  const { chainId: walletChainId, isConnected } = useConnection();

  // hook for switching chain state in wagmi/wallet state
  const {
    trySwitchChain,
    isPending: isSwitchChainPending,
    canSwitchChain,
  } = useSwitchChain();

  // Guards Ledger Live and Safe, that cannot switch chains from dapp from having access to non-target tokens/chains
  const supportedChainIds = useMemo(() => {
    const chainIds = config.supportedChains.filter(isChainSupported);
    // a wallet that cannot switch acts only on its own chain
    return !canSwitchChain && walletChainId && chainIds.includes(walletChainId)
      ? [walletChainId]
      : chainIds;
  }, [isChainSupported, canSwitchChain, walletChainId]);

  // one of the page's chains, whatever the env configures
  const defaultChainId = supportedChainIds.includes(config.defaultChain)
    ? config.defaultChain
    : (supportedChainIds[0] ?? config.defaultChain);

  // State for current chain ID as source of truth over wagmi state
  // wagmi state will enable all supported chains but our local state will override it
  const [chainId, setChainId] = useState<number>(defaultChainId);

  // callback that requests a chain change, soft syncing on edge-cases
  const requestChangeChain = useCallback(
    async (
      newChainId: number,
      { forceChainStateChange = true }: RequestChangeChainOptions = {},
    ) => {
      if (canSwitchChain) {
        const { success } = await trySwitchChain(newChainId);
        if (!success && !forceChainStateChange) return false;
      }
      // wallet-state sync does not fire when the wallet is already on newChainId, so set it explicitly
      setChainId(newChainId);
      return true;
    },
    [trySwitchChain, canSwitchChain],
  );

  // smart sync wagmi state to local state.
  // Done during render (not in an effect) so that no frame is committed where the wallet
  // is already on the new chain while `chainId` still points to the old one: such a frame
  // flashes "wrong network" UI (isChainMatched=false) on every chain switch.
  // https://react.dev/reference/react/useState#storing-information-from-previous-renders
  const [prevWalletState, setPrevWalletState] = useState<{
    walletChainId: number | undefined;
    isConnected: boolean;
  } | null>(null);
  if (
    !prevWalletState ||
    prevWalletState.walletChainId !== walletChainId ||
    prevWalletState.isConnected !== isConnected
  ) {
    setPrevWalletState({ walletChainId, isConnected });
    if (
      !walletChainId ||
      !config.supportedChains.includes(walletChainId) ||
      !isChainSupported(walletChainId)
    ) {
      // Resets 'chainId' to the default when the wallet is disconnected or on an unsupported chain
      setChainId(defaultChainId);
    } else if (isConnected) {
      setChainId(walletChainId);
    }
  }

  // manifest refetch can drop the current chain at runtime
  if (!isChainSupported(chainId) && isChainSupported(defaultChainId)) {
    setChainId(defaultChainId);
  }

  return useMemo(
    () => ({
      chainId,
      setChainId,
      chainType: getChainTypeByChainId(chainId) ?? DAPP_CHAIN_TYPE.Ethereum,
      requestChangeChain,
      isSwitchChainPending,
      canSwitchChain,

      defaultChainId,
      wagmiChain: wagmiChainMap[chainId],
      wagmiWalletChain: walletChainId
        ? wagmiChainMap[walletChainId]
        : undefined,

      isChainIdOnL2: isSupportedL2Chain(chainId),
      supportedChainIds,
    }),
    [
      canSwitchChain,
      chainId,
      defaultChainId,
      isSwitchChainPending,
      requestChangeChain,
      supportedChainIds,
      walletChainId,
    ],
  );
};

/**
 * Enables L1 and every Lido L2, for pages whose flows check their own chain
 */
export const SupportL1AndL2Chains: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const isChainSupported = useCallback(
    (chainId: number) =>
      isSupportedL1Chain(chainId) || isSupportedL2Chain(chainId),
    [],
  );
  const contextValue = useSupportedChainLogic(isChainSupported);

  return (
    <DappChainContext.Provider value={contextValue}>
      <LidoSDKL2Provider>{children}</LidoSDKL2Provider>
    </DappChainContext.Provider>
  );
};

/**
 * Enables L1 chains and the given L2 chains, for pages with their own L2 set
 * @param l2ChainIds must be a stable reference
 */
export const SupportL1AndCustomL2Chains: React.FC<
  React.PropsWithChildren<{ l2ChainIds: readonly number[] }>
> = ({ l2ChainIds, children }) => {
  const isChainSupported = useCallback(
    (chainId: number) =>
      isSupportedL1Chain(chainId) ||
      (isSupportedL2StakingChain(chainId) && l2ChainIds.includes(chainId)),
    [l2ChainIds],
  );
  const contextValue = useSupportedChainLogic(isChainSupported);

  return (
    <DappChainContext.Provider value={contextValue}>
      <LidoSDKL2Provider>{children}</LidoSDKL2Provider>
    </DappChainContext.Provider>
  );
};

/**
 * Enables only L1 chains - Ethereum Mainnet and testnets
 * @remarks
 * Value of this context only allows L1 chains and no chain switch
 * this is actual for most pages and can be overriden by SupportL2Chains on per page basis
 * for safety reasons this cannot be default context value
 * in order to prevent accidental useDappChain/useDappStatus misusage in top-lvl components
 */
export const SupportOnlyL1Chains: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const isOnlyL1Chain = useCallback(
    (chainId: number) => isSupportedL1Chain(chainId),
    [],
  );
  const contextValue = useSupportedChainLogic(isOnlyL1Chain);

  return (
    <DappChainContext.Provider value={contextValue}>
      <LidoSDKProvider>
        {/* Stub LidoSDKL2Provider for hooks that gives isL2:false. Will be overriden in SupportL2Chains */}
        <LidoSDKL2Provider>{children}</LidoSDKL2Provider>
      </LidoSDKProvider>
    </DappChainContext.Provider>
  );
};
