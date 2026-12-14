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

import { CHAINS, type CHAIN_ID } from 'consts/chains';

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

export enum DAPP_CHAIN_TYPE {
  Ethereum = 'Ethereum',
  Optimism = 'Optimism',
  Unichain = 'Unichain',
  Base = 'Base',
  Arbitrum = 'Arbitrum',
  Linea = 'Linea',
}

export type SupportedChainLabels = {
  [key in DAPP_CHAIN_TYPE]: string;
};

export const ETHEREUM_CHAINS = new Set([
  CHAINS.Mainnet,
  CHAINS.Hoodi,
  CHAINS.Sepolia,
]);

export const OPTIMISM_CHAINS = new Set([
  CHAINS.Optimism,
  CHAINS.OptimismSepolia,
]);

export const UNICHAIN_CHAINS = new Set([
  CHAINS.Unichain,
  CHAINS.UnichainSepolia,
]);

export const BASE_CHAINS = new Set([CHAINS.Base]);

export const ARBITRUM_CHAINS = new Set([CHAINS.Arbitrum]);

export const LINEA_CHAINS = new Set([CHAINS.Linea]);

export const CHAIN_MAP = new Map<number, DAPP_CHAIN_TYPE>([
  ...[...ETHEREUM_CHAINS].map((id) => [id, DAPP_CHAIN_TYPE.Ethereum] as const),
  ...[...OPTIMISM_CHAINS].map((id) => [id, DAPP_CHAIN_TYPE.Optimism] as const),
  ...[...UNICHAIN_CHAINS].map((id) => [id, DAPP_CHAIN_TYPE.Unichain] as const),
  ...[...BASE_CHAINS].map((id) => [id, DAPP_CHAIN_TYPE.Base] as const),
  ...[...ARBITRUM_CHAINS].map((id) => [id, DAPP_CHAIN_TYPE.Arbitrum] as const),
  ...[...LINEA_CHAINS].map((id) => [id, DAPP_CHAIN_TYPE.Linea] as const),
]);

export const getChainTypeByChainId = (
  chainId?: number,
): DAPP_CHAIN_TYPE | null =>
  chainId ? (CHAIN_MAP.get(chainId) ?? null) : null;

export const CHAIN_NAME_OVERRIDE: Record<number, string> = {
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
  const chain = wagmiChainMap[chainId];

  if (!chainType) return chain.name;

  if (CHAIN_NAME_OVERRIDE[chainId]) return CHAIN_NAME_OVERRIDE[chainId];

  return chain.testnet ? `${chainType}(${chain.name})` : chainType;
};
