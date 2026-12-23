import {
  SLIDER_STEPS,
  getSliderAmount,
  getSliderPosition,
} from '../withdraw-slider';

const ETHER = 10n ** 18n;
const open = { min: 0n, max: 10n * ETHER };
const floored = { min: 2n * ETHER, max: 10n * ETHER };

describe('getSliderPosition', () => {
  it('is the share of the way from the minimum to the maximum', () => {
    expect(getSliderPosition(5n * ETHER, open)).toBe(SLIDER_STEPS / 2);
    expect(getSliderPosition(6n * ETHER, floored)).toBe(SLIDER_STEPS / 2);
  });

  it('stops at the ends', () => {
    expect(getSliderPosition(null, open)).toBe(0);
    expect(getSliderPosition(ETHER, floored)).toBe(0);
    expect(getSliderPosition(10n * ETHER, open)).toBe(SLIDER_STEPS);
    expect(getSliderPosition(11n * ETHER, open)).toBe(SLIDER_STEPS);
  });

  it('is the start when nothing can be withdrawn', () => {
    expect(getSliderPosition(ETHER, { min: 0n, max: 0n })).toBe(0);
  });
});

describe('getSliderAmount', () => {
  it('gives the exact ends', () => {
    expect(getSliderAmount(SLIDER_STEPS, open, 18)).toBe(10n * ETHER);
    expect(getSliderAmount(0, open, 18)).toBeNull();
    expect(getSliderAmount(0, floored, 18)).toBe(2n * ETHER);
  });

  it('gives an amount between the ends, rounded up to the shown digits', () => {
    expect(getSliderAmount(SLIDER_STEPS / 2, floored, 18)).toBe(6n * ETHER);
    // a third of 10: 3.33 → 3.3300, already within the digits
    expect(getSliderAmount(333, open, 18)).toBe(3_330_000_000_000_000_000n);
    const uneven = { min: 0n, max: 1_234_567_890_123_456_789n };

    expect(getSliderAmount(500, uneven, 18)).toBe(617_300_000_000_000_000n);
  });

  it('never passes the maximum', () => {
    const uneven = { min: 0n, max: 10n * ETHER + 1n };

    expect(getSliderAmount(999, uneven, 18)).toBeLessThanOrEqual(uneven.max);
    expect(getSliderAmount(1000, uneven, 18)).toBe(uneven.max);
  });

  it('gives the only amount of a range with one, or none at the start', () => {
    const single = { min: 3n * ETHER, max: 3n * ETHER };

    expect(getSliderAmount(1, single, 18)).toBe(3n * ETHER);
    expect(getSliderAmount(0, single, 18)).toBeNull();
    expect(getSliderPosition(3n * ETHER, single)).toBe(SLIDER_STEPS);
    expect(getSliderPosition(null, single)).toBe(0);
  });

  it('moves by every step on a range narrower than the shown digits', () => {
    const narrow = { min: 0n, max: ETHER / 100n };
    const amounts = [499, 500, 501].map((position) =>
      getSliderAmount(position, narrow, 18),
    );

    expect(new Set(amounts).size).toBe(3);
    expect(getSliderPosition(amounts[1], narrow)).toBe(500);
  });

  it('gives no amount when nothing can be withdrawn', () => {
    expect(getSliderAmount(500, { min: 0n, max: 0n }, 18)).toBeNull();
  });

  it('goes there and back to the same position', () => {
    for (const position of [1, 250, 500, 999]) {
      const amount = getSliderAmount(position, floored, 18);

      expect(getSliderPosition(amount, floored)).toBe(position);
    }
  });
});
