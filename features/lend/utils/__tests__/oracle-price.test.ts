import {
  formatPriceLine,
  getOraclePriceRate,
  truncateDecimal,
} from '../oracle-price';

describe('truncateDecimal', () => {
  it('cuts the fraction without rounding it up', () => {
    expect(truncateDecimal('1.234569', 5)).toBe('1.23456');
    expect(truncateDecimal('0.999999', 5)).toBe('0.99999');
  });

  it('pads a short fraction and a whole number', () => {
    expect(truncateDecimal('1.2', 5)).toBe('1.20000');
    expect(truncateDecimal('3', 5)).toBe('3.00000');
  });
});

describe('getOraclePriceRate', () => {
  it('reads a price of tokens with equal decimals', () => {
    expect(
      getOraclePriceRate({
        price: 12n * 10n ** 35n,
        loanDecimals: 18,
        collateralDecimals: 18,
      }),
    ).toBe('1.2');
  });

  it('follows the decimals of the two tokens', () => {
    // 1 collateral token of 18 decimals for 1.05 loan tokens of 6 decimals
    expect(
      getOraclePriceRate({
        price: 105n * 10n ** 22n,
        loanDecimals: 6,
        collateralDecimals: 18,
      }),
    ).toBe('1.05');
  });
});

describe('formatPriceLine', () => {
  it('names the collateral token and the unit of the price', () => {
    expect(
      formatPriceLine({
        collateralSymbol: 'wstETH',
        rate: '1.234567',
        unitSymbol: 'stETH',
      }),
    ).toBe('1 wstETH = 1.23456 stETH');
  });
});
