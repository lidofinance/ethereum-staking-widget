import {
  getPrettyChainName,
  useDappStatus,
  useTokenSlots,
  type PositionTokenList,
} from 'modules/web3';

import type { TokenOnChain } from 'utils/token-on-chain';

export type FormTokens = {
  tokenList: PositionTokenList;
  /** keeps only the tokens the form can take, as its picker does; keep it memoized */
  filter?: (token: TokenOnChain) => boolean;
};

/**
 * The dapp chain's name when the form takes none of its tokens there (the
 * form then stays on the default chain), else null
 */
export const useUnavailableChainName = ({ tokenList, filter }: FormTokens) => {
  const { chainId } = useDappStatus();
  const slots = useTokenSlots({ tokenList, chainId });
  const hasTokens = filter ? slots.some(filter) : slots.length > 0;
  return hasTokens ? null : getPrettyChainName(chainId);
};
