import { getLendHeroAction } from '../hero-action';

const connected = {
  isWalletResolving: false,
  isWalletConnected: true,
  isOnMarketChain: true,
  isWalletConnectionAllowed: true,
};

describe('getLendHeroAction', () => {
  it('offers the form to a wallet on the chain of the market', () => {
    expect(getLendHeroAction(connected)).toBe('lend');
  });

  it('offers the chain switch to a wallet on another chain', () => {
    expect(getLendHeroAction({ ...connected, isOnMarketChain: false })).toBe(
      'wallet',
    );
  });

  it('offers the connection without a wallet, where it is allowed', () => {
    const disconnected = { ...connected, isWalletConnected: false };

    expect(getLendHeroAction(disconnected)).toBe('wallet');
    expect(
      getLendHeroAction({ ...disconnected, isWalletConnectionAllowed: false }),
    ).toBe('none');
  });

  it('decides nothing while the wallet is being restored', () => {
    expect(
      getLendHeroAction({
        ...connected,
        isWalletConnected: false,
        isWalletResolving: true,
      }),
    ).toBe('pending');
  });
});
