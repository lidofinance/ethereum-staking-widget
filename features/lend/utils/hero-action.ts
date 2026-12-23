type HeroActionArgs = {
  /** the wallet of the last visit is still being restored */
  isWalletResolving: boolean;
  isWalletConnected: boolean;
  /** the wallet is on the chain of the market */
  isOnMarketChain: boolean;
  /** false where the app offers no wallet connection */
  isWalletConnectionAllowed: boolean;
};

export type LendHeroAction = 'pending' | 'wallet' | 'lend' | 'none';

/**
 * What the hero of a market offers. While the wallet is being restored the
 * answer is not known yet: showing the connect button first and the form
 * button a moment later would swap two buttons of different widths.
 */
export const getLendHeroAction = ({
  isWalletResolving,
  isWalletConnected,
  isOnMarketChain,
  isWalletConnectionAllowed,
}: HeroActionArgs): LendHeroAction => {
  if (isWalletResolving) return 'pending';
  if (!isWalletConnected) return isWalletConnectionAllowed ? 'wallet' : 'none';
  // the connect button asks to switch the chain
  return isOnMarketChain ? 'lend' : 'wallet';
};
