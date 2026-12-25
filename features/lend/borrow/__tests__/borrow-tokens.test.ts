import { getLendBorrowTokens } from '../borrow-tokens';

const WETH = '0x1111111111111111111111111111111111111111';
const USDC = '0x2222222222222222222222222222222222222222';
const ethMarket = { loanToken: WETH, loanSymbol: 'ETH' } as const;
const bundler = { weth: WETH, coreActions: true } as const;

describe('getLendBorrowTokens', () => {
  it('offers native ETH first where the bundler unwraps it for this core', () => {
    expect(getLendBorrowTokens(ethMarket, bundler)).toEqual(['ETH', 'WETH']);
  });

  it('offers only the loan token when the bundler does not act on this core', () => {
    expect(
      getLendBorrowTokens(ethMarket, { ...bundler, coreActions: false }),
    ).toEqual(['WETH']);
    expect(getLendBorrowTokens(ethMarket, undefined)).toEqual(['WETH']);
  });

  it('offers only the loan token of a market with another loan', () => {
    expect(
      getLendBorrowTokens({ loanToken: USDC, loanSymbol: 'USDC' }, bundler),
    ).toEqual(['USDC']);
  });
});
