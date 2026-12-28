import { getAxisStep } from '../axis-step';

describe('getAxisStep', () => {
  it('rounds the step up to 1, 2 or 5 times a power of ten', () => {
    expect(getAxisStep(2.4, 3)).toBe(1);
    expect(getAxisStep(5.13, 3)).toBe(2);
    expect(getAxisStep(12, 3)).toBe(5);
    expect(getAxisStep(27, 3)).toBe(10);
    expect(getAxisStep(0.05, 3)).toBeCloseTo(0.02);
    expect(getAxisStep(229_430_000, 3)).toBe(100_000_000);
  });

  it('is one for an axis without values', () => {
    expect(getAxisStep(0, 3)).toBe(1);
  });
});
