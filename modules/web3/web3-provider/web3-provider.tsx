import {
  createContext,
  useContext,
  FC,
  PropsWithChildren,
  useEffect,
  useMemo,
} from 'react';
import invariant from 'tiny-invariant';
import type { PublicClient } from 'viem';
import { useThemeToggle } from '@lidofinance/lido-app-ui';
import { ThemeProvider, themeDark, themeLight } from '@lidofinance/lido-ui';
import {
  WagmiProvider,
  createConfig,
  useConnection,
  useConnections,
  usePublicClient,
  fallback,
  type Config,
} from 'wagmi';
import * as wagmiChains from 'wagmi/chains';
import { Chain } from 'wagmi/chains';

import {
  ReefKnotProvider,
  getDefaultConfig,
  getDefaultWalletsModalConfig,
  WalletIdsEthereum,
  WalletsListEthereum,
} from 'reef-knot';
import { ReefKnotWalletsModal } from '@reef-knot/ui-lido-legacy';

import { config, useConfig } from 'config';
import { CHAIN_ID, CHAINS } from 'consts/chains';
import { useUserConfig } from 'config/user-config';
import { useGetRpcUrlByChainId } from 'config/rpc';
import { MATOMO_INPUT_EVENTS_TYPES } from 'consts/matomo';
import {
  DISCONNECTED_CHAIN_ID,
  getTrackedChain,
  setTrackedChain,
} from 'utils/tracked-chain';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { TransactionManagerProvider } from '../transaction-manager';
import { SupportOnlyL1Chains } from './dapp-chain';
import {
  WalletResolvingContext,
  useWalletResolvingTracker,
} from './wallet-resolving';
import { createHttpTransports, useWeb3Transport } from './web3-transport';
import { walletMetricProps } from './wallet-metric-props';
import { wagmiChainMap } from '../consts';

type ChainsList = [Chain, ...Chain[]];

const WALLETS_PINNED: WalletIdsEthereum[] = ['browserExtension'];

const WALLETS_SHOWN: WalletIdsEthereum[] = [
  'browserExtension',
  'metaMask',
  'okx',
  'ledgerHID',
  'ledgerLive',
  'walletConnect',
  'bitget',
  'anchorageDigital',
  'imToken',
  'ambire',
  'safe',
  'dappBrowserInjected',
  'coinbaseSmartWallet',
];

type Web3ProviderContextValue = {
  mainnetConfig: Config;
  publicClientMainnet: PublicClient;
};

const Web3ProviderContext = createContext<Web3ProviderContextValue | null>(
  null,
);
Web3ProviderContext.displayName = 'Web3ProviderContext';

export const useMainnetOnlyWagmi = () => {
  const value = useContext(Web3ProviderContext);
  invariant(value, 'useMainnetOnlyWagmi was used outside of Web3Provider');
  return value;
};

export const Web3Provider: FC<PropsWithChildren> = ({ children }) => {
  const {
    defaultChain: defaultChainId,
    supportedChainIds,
    walletconnectProjectId,
    isWalletConnectionAllowed,
  } = useUserConfig();
  const { wallets } = useConfig().externalConfig;

  const { themeName } = useThemeToggle();

  const { supportedChains, defaultChain } = useMemo(() => {
    // must preserve order of supportedChainIds
    const supportedChains = supportedChainIds
      .map((id) => wagmiChainMap[id])
      .filter((chain) => chain) as ChainsList;

    const defaultChain = wagmiChainMap[defaultChainId] || supportedChains[0];
    return {
      supportedChains,
      defaultChain,
    };
  }, [defaultChainId, supportedChainIds]);

  const getRpcUrlByChainId = useGetRpcUrlByChainId();

  const backendRPC: Record<number, string> = useMemo(
    () =>
      supportedChainIds.reduce(
        (res, curr) => ({
          ...res,
          [curr]: getRpcUrlByChainId(curr as CHAIN_ID),
        }),
        {},
      ),
    [supportedChainIds, getRpcUrlByChainId],
  );
  const { transportMap, onActiveConnection } = useWeb3Transport(
    supportedChains,
    backendRPC,
  );

  const mainnetConfig = useMemo(() => {
    return createConfig({
      chains: [wagmiChains.mainnet],
      ssr: true,
      ccipRead: false,
      connectors: [],
      batch: {
        multicall: false,
      },
      pollingInterval: config.PROVIDER_POLLING_INTERVAL,
      transports: {
        [wagmiChains.mainnet.id]: fallback(
          createHttpTransports(getRpcUrlByChainId(CHAINS.Mainnet)),
          // one pass over the stack per request, no transport-level retries:
          // see the note in runtime-mutable-transport.ts
          { retryCount: 0 },
        ),
      },
    });
  }, [getRpcUrlByChainId]);

  const publicClientMainnet = usePublicClient({
    config: mainnetConfig,
  });

  // stabilize for useMemo deps, prevents disconnect when config object is recreated w/o updates
  const stableWalletsDisabled = wallets.disabled.join(',');

  const { wagmiConfig, reefKnotConfig, walletsModalConfig } = useMemo(() => {
    const disabledSet = new Set(
      stableWalletsDisabled.split(',').filter(Boolean),
    );

    const walletsPinned = WALLETS_PINNED.filter(
      (walletId) => !disabledSet.has(walletId),
    );
    const walletsShown = WALLETS_SHOWN.filter(
      (walletId) => !disabledSet.has(walletId),
    );

    const filteredConfigs = getDefaultConfig({
      // Reef-Knot config args
      rpc: backendRPC,
      defaultChain: defaultChain,
      walletconnectProjectId,
      walletsList: WalletsListEthereum,

      // Wagmi config args
      transports: transportMap,
      chains: supportedChains,
      autoConnect: isWalletConnectionAllowed,
      ssr: true,
      ccipRead: false,
      pollingInterval: config.PROVIDER_POLLING_INTERVAL,
      batch: {
        multicall: false,
      },

      // Wallets config args
      ...getDefaultWalletsModalConfig(),
      ...walletMetricProps,
      walletsPinned,
      walletsShown,
    });

    const filteredWalletsDataList = filteredConfigs.walletsDataList.filter(
      (wallet) => !disabledSet.has(wallet.walletId),
    );
    filteredConfigs.walletsDataList = filteredWalletsDataList;
    filteredConfigs.reefKnotConfig.walletDataList = [
      ...filteredWalletsDataList,
    ];

    return filteredConfigs;
  }, [
    backendRPC,
    supportedChains,
    defaultChain,
    walletconnectProjectId,
    isWalletConnectionAllowed,
    transportMap,
    stableWalletsDisabled,
  ]);

  // wagmi can retain several connections while tracking the current one
  // separately; the first `useConnections` entry may belong to an obsolete
  // wallet, so wallet-first reads must follow the current connection only
  const connections = useConnections({ config: wagmiConfig });
  const {
    connector: currentConnector,
    status,
    chainId: walletChainId,
  } = useConnection({
    config: wagmiConfig,
  });
  const activeConnection = useMemo(() => {
    if (status !== 'connected' || !currentConnector) return null;
    return (
      connections.find(
        (connection) => connection.connector.uid === currentConnector.uid,
      ) ?? null
    );
  }, [connections, currentConnector, status]);

  useEffect(() => {
    void onActiveConnection(activeConnection);
  }, [activeConnection, onActiveConnection]);

  const isWalletResolving = useWalletResolvingTracker(status);

  // analytics read the wallet chain outside React; every change, including
  // a disconnect (reported as 0), is an event of its own
  useEffect(() => {
    const nextChain =
      status === 'connected' && walletChainId
        ? walletChainId
        : DISCONNECTED_CHAIN_ID;
    if (nextChain === getTrackedChain()) return;
    setTrackedChain(nextChain);
    trackMatomoEvent(MATOMO_INPUT_EVENTS_TYPES.walletChainChanged, {
      chainId: nextChain,
      value: nextChain,
    });
  }, [status, walletChainId]);

  return (
    <Web3ProviderContext.Provider
      value={{ mainnetConfig, publicClientMainnet }}
    >
      {/* default wagmi autoConnect, MUST be false in our case, because we use custom autoConnect from Reef Knot */}
      <WagmiProvider config={wagmiConfig} reconnectOnMount={false}>
        <ReefKnotProvider config={reefKnotConfig}>
          {/* reef-knot's wallets modal is built on lido-ui: its theme and colours */}
          <ThemeProvider theme={themeName === 'dark' ? themeDark : themeLight}>
            <ReefKnotWalletsModal
              config={walletsModalConfig}
              darkThemeEnabled={themeName === 'dark'}
            />
          </ThemeProvider>
          <WalletResolvingContext.Provider value={isWalletResolving}>
            <TransactionManagerProvider>
              <SupportOnlyL1Chains>{children}</SupportOnlyL1Chains>
            </TransactionManagerProvider>
          </WalletResolvingContext.Provider>
        </ReefKnotProvider>
      </WagmiProvider>
    </Web3ProviderContext.Provider>
  );
};
