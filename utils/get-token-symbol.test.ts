import { getTokenSymbol } from './get-token-symbol';

describe('getTokenSymbol', () => {
  it('maps token ids to symbols, unknown ones as given', () => {
    expect(getTokenSymbol('steth')).toBe('stETH');
    expect(getTokenSymbol('unknown')).toBe('unknown');
  });
});
