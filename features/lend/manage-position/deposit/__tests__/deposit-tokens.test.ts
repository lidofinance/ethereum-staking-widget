import { canDepositNative, getLendDepositTokens } from '../deposit-tokens';

const WETH = '0x1111111111111111111111111111111111111111';
const USDC = '0x2222222222222222222222222222222222222222';
const bundler = { weth: WETH } as const;

describe('getLendDepositTokens', () => {
  it('offers native ETH first when the bundler wraps the loan token', () => {
    expect(
      getLendDepositTokens({ loanToken: WETH, loanSymbol: 'ETH' }, bundler),
    ).toEqual(['ETH', 'WETH']);
  });

  it('offers only wrapped ETH without a bundler', () => {
    expect(
      getLendDepositTokens({ loanToken: WETH, loanSymbol: 'ETH' }, undefined),
    ).toEqual(['WETH']);
  });

  it('offers the loan token of another market, never native ETH', () => {
    const market = { loanToken: USDC, loanSymbol: 'USDC' } as const;

    expect(getLendDepositTokens(market, bundler)).toEqual(['USDC']);
    expect(canDepositNative(market, bundler)).toBe(false);
  });

  it('offers nothing for a loan token the form does not know', () => {
    expect(
      getLendDepositTokens({ loanToken: USDC, loanSymbol: 'DAI' }, bundler),
    ).toEqual([]);
  });
});
