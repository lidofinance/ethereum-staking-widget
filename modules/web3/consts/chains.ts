import {
  arbitrum,
  base,
  hoodi,
  linea,
  mainnet,
  optimism,
  optimismSepolia,
  sepolia,
  unichain,
  unichainSepolia,
  type Chain,
} from 'wagmi/chains';

import {
  CHAINS,
  LIDO_MULTICHAIN_CHAIN_NAMES,
  type CHAIN_ID,
} from 'consts/chains';

// named imports only: the full wagmi chain list costs ~66 KB gz in the entry
const KNOWN_WAGMI_CHAINS = {
  [CHAINS.Mainnet]: mainnet,
  [CHAINS.Hoodi]: hoodi,
  [CHAINS.Sepolia]: sepolia,
  [CHAINS.Optimism]: optimism,
  [CHAINS.OptimismSepolia]: optimismSepolia,
  [CHAINS.Unichain]: unichain,
  [CHAINS.UnichainSepolia]: unichainSepolia,
  [CHAINS.Base]: base,
  [CHAINS.Linea]: linea,
  [CHAINS.Arbitrum]: arbitrum,
} satisfies Record<CHAIN_ID, Chain>;

/** the app's chains (`CHAINS`) by id; config drops any other id */
export const wagmiChainMap: Record<number, Chain> = KNOWN_WAGMI_CHAINS;

export const CHAIN_SWITCH_TIMEOUT = 10_000; // 10 seconds

export type DappChainType =
  'Ethereum' | 'Optimism' | 'Unichain' | 'Base' | 'Arbitrum' | 'Linea';

export type SupportedChainLabels = {
  [key in DappChainType]: string;
};

const ETHEREUM_CHAINS = new Set([CHAINS.Mainnet, CHAINS.Hoodi, CHAINS.Sepolia]);

const OPTIMISM_CHAINS = new Set([CHAINS.Optimism, CHAINS.OptimismSepolia]);

const UNICHAIN_CHAINS = new Set([CHAINS.Unichain, CHAINS.UnichainSepolia]);

const BASE_CHAINS = new Set([CHAINS.Base]);

const ARBITRUM_CHAINS = new Set([CHAINS.Arbitrum]);

const LINEA_CHAINS = new Set([CHAINS.Linea]);

const CHAIN_MAP = new Map<number, DappChainType>([
  ...[...ETHEREUM_CHAINS].map((id) => [id, 'Ethereum'] as const),
  ...[...OPTIMISM_CHAINS].map((id) => [id, 'Optimism'] as const),
  ...[...UNICHAIN_CHAINS].map((id) => [id, 'Unichain'] as const),
  ...[...BASE_CHAINS].map((id) => [id, 'Base'] as const),
  ...[...ARBITRUM_CHAINS].map((id) => [id, 'Arbitrum'] as const),
  ...[...LINEA_CHAINS].map((id) => [id, 'Linea'] as const),
]);

export const getChainTypeByChainId = (
  chainId?: number,
): DappChainType | null => (chainId ? (CHAIN_MAP.get(chainId) ?? null) : null);

const CHAIN_NAME_OVERRIDE: Record<number, string> = {
  [CHAINS.Optimism]: 'Optimism',
  [CHAINS.Unichain]: 'Unichain',
  [CHAINS.Base]: 'Base',
  [CHAINS.Arbitrum]: 'Arbitrum',
  [CHAINS.Linea]: 'Linea',
};

// Ethereum example:
// - Ethereum
// - or
// - Ethereum(Hoodi)
// - or
// - Ethereum(Sepolia)
export const getPrettyChainName = (chainId: number): string => {
  const chainType = getChainTypeByChainId(chainId);
  const chain: Chain | undefined = wagmiChainMap[chainId];

  if (!chainType) {
    return (
      chain?.name ?? LIDO_MULTICHAIN_CHAIN_NAMES[chainId] ?? `chain ${chainId}`
    );
  }

  if (CHAIN_NAME_OVERRIDE[chainId]) return CHAIN_NAME_OVERRIDE[chainId];

  return chain?.testnet ? `${chainType}(${chain.name})` : chainType;
};
