/** a token id (as in TOKENS) on a chain */
export type TokenOnChain = { token: string; chainId: number };

export const isSameTokenOnChain = (a: TokenOnChain, b: TokenOnChain) =>
  a.token === b.token && a.chainId === b.chainId;

/**
 * keeps `value`'s identity when it stays, so callers can skip updates with
 * `!==`
 */
export const keepOrFirst = <T extends TokenOnChain>(
  value: T,
  list: readonly T[],
): T =>
  list.some((item) => isSameTokenOnChain(item, value))
    ? value
    : (list[0] ?? value);

/** undefined when the chain has none of `list` */
export const pickTokenOnChain = (
  list: readonly TokenOnChain[],
  current: TokenOnChain,
  chainId: number,
): TokenOnChain | undefined => {
  const onChain = list.filter((item) => item.chainId === chainId);
  const picked =
    onChain.find((item) => item.token === current.token) ?? onChain[0];
  return picked && { token: picked.token, chainId };
};

type FollowChainArgs = { chainId: number; defaultChainId: number };

/**
 * `current` on `chainId`, the same token when the list has it there; a
 * chain with none of `list` gives the default chain's. `current` itself when
 * nothing changes
 */
export const followChain = (
  list: readonly TokenOnChain[],
  current: TokenOnChain,
  { chainId, defaultChainId }: FollowChainArgs,
): TokenOnChain => {
  if (current.chainId === chainId) return current;
  const next =
    pickTokenOnChain(list, current, chainId) ??
    pickTokenOnChain(list, current, defaultChainId);
  return next && !isSameTokenOnChain(next, current) ? next : current;
};
