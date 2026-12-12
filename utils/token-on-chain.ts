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
