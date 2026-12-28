import { canUseNativeLoan, getLendLoanTokens } from '../loan-tokens';

const WETH = '0x1111111111111111111111111111111111111111';
const USDC = '0x2222222222222222222222222222222222222222';
const bundler = { weth: WETH } as const;

describe('getLendLoanTokens', () => {
  it('offers native ETH first when the bundler wraps the loan token', () => {
    expect(
      getLendLoanTokens({ loanToken: WETH, loanSymbol: 'ETH' }, bundler),
    ).toEqual(['ETH', 'WETH']);
  });

  it('offers only wrapped ETH without a bundler', () => {
    expect(
      getLendLoanTokens({ loanToken: WETH, loanSymbol: 'ETH' }, undefined),
    ).toEqual(['WETH']);
  });

  it('offers the loan token of another market, never native ETH', () => {
    const market = { loanToken: USDC, loanSymbol: 'USDC' } as const;

    expect(getLendLoanTokens(market, bundler)).toEqual(['USDC']);
    expect(canUseNativeLoan(market, bundler)).toBe(false);
  });

  it('offers nothing for a loan token the form does not know', () => {
    expect(
      getLendLoanTokens({ loanToken: USDC, loanSymbol: 'DAI' }, bundler),
    ).toEqual([]);
  });
});
