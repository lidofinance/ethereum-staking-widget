import { formatHistoryRateAxis, formatHistoryUsd } from '../format';

describe('formatHistoryUsd', () => {
  it('shortens from a thousand and keeps cents below', () => {
    expect(formatHistoryUsd(0)).toBe('$0');
    expect(formatHistoryUsd(0.5)).toBe('$0.5');
    expect(formatHistoryUsd(12.345)).toBe('$12.35');
    expect(formatHistoryUsd(999)).toBe('$999');
    expect(formatHistoryUsd(79_992)).toBe('$80K');
    expect(formatHistoryUsd(1_952_905)).toBe('$2M');
  });
});

describe('formatHistoryRateAxis', () => {
  it('drops the fraction when the step is a whole percent', () => {
    expect(formatHistoryRateAxis(4, 2)).toBe('4%');
    expect(formatHistoryRateAxis(0.04, 0.02)).toBe('0.04%');
  });
});
