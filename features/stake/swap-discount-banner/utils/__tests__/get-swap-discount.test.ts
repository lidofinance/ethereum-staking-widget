import { parseEther } from 'viem';

import { getSwapDiscount } from '../get-swap-discount';

const ONE_ETH = parseEther('1');

const quote = (sellAmount: string, buyAmount: string) => ({
  sellAmount: parseEther(sellAmount),
  buyAmount: parseEther(buyAmount),
});

describe('getSwapDiscount', () => {
  it('hides the banner below a market rate of 1.006', () => {
    expect(
      getSwapDiscount({
        sellAmountBeforeFee: ONE_ETH,
        quote: quote('1', '1.0059'),
      }),
    ).toBeNull();
  });

  it('shows the discount after the partner fee at a market rate of 1.006', () => {
    const discount = getSwapDiscount({
      sellAmountBeforeFee: ONE_ETH,
      quote: quote('1', '1.006'),
    });

    // 1.006 * 0.997 = 1.002982 stETH for 1 ETH
    expect(discount).toBeCloseTo((1 - 1 / 1.002982) * 100, 6);
  });

  it('counts network costs taken from the sell amount', () => {
    const discount = getSwapDiscount({
      sellAmountBeforeFee: ONE_ETH,
      quote: quote('0.999', '1.006'),
    });

    // market rate is 1.007, the user still gets 1.002982 stETH for 1 ETH
    expect(discount).toBeCloseTo((1 - 1 / 1.002982) * 100, 6);
  });

  it('hides the banner when network costs take the whole discount', () => {
    expect(
      getSwapDiscount({
        sellAmountBeforeFee: ONE_ETH,
        quote: quote('0.99', '1.0'),
      }),
    ).toBeNull();
  });
});
