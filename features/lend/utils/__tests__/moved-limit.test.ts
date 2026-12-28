import { fitToMovedLimit } from '../moved-limit';

const ETHER = 10n ** 18n;

describe('fitToMovedLimit', () => {
  it('keeps an amount the limit allows, however the limit grew', () => {
    expect(fitToMovedLimit(8n * ETHER, 8n * ETHER)).toBe(8n * ETHER);
    expect(fitToMovedLimit(8n * ETHER, 100n * ETHER)).toBe(8n * ETHER);
  });

  it('gives the whole limit when it moved a little under the amount', () => {
    expect(fitToMovedLimit(8n * ETHER, 8n * ETHER - 1000n)).toBe(
      8n * ETHER - 1000n,
    );
    // one part in ten thousand is the most
    const edge = 8n * ETHER - (8n * ETHER) / 10_000n;
    expect(fitToMovedLimit(8n * ETHER, edge)).toBe(edge);
  });

  it('gives no amount when the limit moved further', () => {
    const edge = 8n * ETHER - (8n * ETHER) / 10_000n;

    expect(fitToMovedLimit(8n * ETHER, edge - 1n)).toBeUndefined();
    expect(fitToMovedLimit(8n * ETHER, 0n)).toBeUndefined();
  });
});
