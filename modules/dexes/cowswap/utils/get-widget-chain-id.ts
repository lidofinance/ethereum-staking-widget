import { mainnet, sepolia } from 'viem/chains';

type GetWidgetChainIdArgs = {
  // the app's chain
  chainId: number;
  // where the profile swaps
  chainIds: readonly number[];
  isTestnet: boolean;
};

/** the network the widget opens on: the app's chain where it swaps, else Ethereum (Sepolia on testnets) */
export const getWidgetChainId = ({
  chainId,
  chainIds,
  isTestnet,
}: GetWidgetChainIdArgs): number =>
  chainIds.includes(chainId) ? chainId : isTestnet ? sepolia.id : mainnet.id;
