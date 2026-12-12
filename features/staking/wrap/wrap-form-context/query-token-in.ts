import type { TokenOnChain } from 'utils/token-on-chain';

export type QueryTokenInParams = {
  chain?: string;
  tokenIn?: string;
};

type ResolveQueryTokenInArgs<T extends TokenOnChain> = {
  /** tokenIn before the query applies */
  current: T;
  /** supported chains, in order: the first is the fallback */
  chainIds: readonly number[];
  /** what can be wrapped or unwrapped, on every supported chain, in order */
  tokens: readonly T[];
};

/**
 * The tokenIn a `?chain=&tokenIn=` link asks for; an invalid param silently
 * drops to the first valid option, as on the stake form. Token params are
 * ids (`steth`, `wsteth`), any case.
 */
export const resolveQueryTokenIn = <T extends TokenOnChain>(
  params: QueryTokenInParams,
  { current, chainIds, tokens }: ResolveQueryTokenInArgs<T>,
): T => {
  const chainParam = params.chain === undefined ? null : Number(params.chain);
  const chainId =
    chainParam === null
      ? current.chainId
      : chainIds.includes(chainParam)
        ? chainParam
        : (chainIds[0] ?? current.chainId);

  const onChain = tokens.filter((item) => item.chainId === chainId);
  const wanted = (params.tokenIn ?? current.token).toLowerCase();
  return onChain.find((item) => item.token === wanted) ?? onChain[0] ?? current;
};
