import { stethByWsteth, wstethBySteth } from '../../../../utils';

// Optimism, block 160263499: the oracle's rate and decimals, and what the
// bridged stETH contract's getTokensByShares / getSharesByTokens returned
const L2_TOTALS = {
  totalShares: 10n ** 27n,
  totalEther: 1250520002986952588117536665n,
};

describe('L2 stETH rate as share totals', () => {
  it('unwraps like getTokensByShares', () => {
    expect(stethByWsteth(L2_TOTALS, 1n)).toBe(1n);
    expect(stethByWsteth(L2_TOTALS, 10n ** 18n)).toBe(1250520002986952588n);
    expect(stethByWsteth(L2_TOTALS, 123456789012345678901n)).toBe(
      154385184164478093840n,
    );
  });

  it('wraps like getSharesByTokens', () => {
    expect(wstethBySteth(L2_TOTALS, 1n)).toBe(0n);
    expect(wstethBySteth(L2_TOTALS, 10n ** 18n)).toBe(799667336477170760n);
    expect(wstethBySteth(L2_TOTALS, 123456789012345678901n)).toBe(
      98724361639526510085n,
    );
  });
});
